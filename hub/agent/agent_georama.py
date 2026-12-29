# -*- coding: utf-8 -*-
"""Agent Georama : l'ordi de la maison qui travaille pour le hub.

Il tourne en continu sur un PC Windows allumé, connecté au OneDrive Georama.
Il échange avec le hub (outil.georama.ca/hub) uniquement par des fichiers dans
le dossier OneDrive du hub : aucun port ouvert, rien d'exposé sur Internet.

Ce qu'il fait :
  - signale qu'il est en ligne (agent.json, toutes les 20 secondes) ;
  - crée un dossier par commande en cours : Hub-Georama/commandes/<numéro>/ ;
  - fait le rendu 3D (PNG) de tout .3mf déposé dans un dossier de commande ;
  - exécute les travaux demandés dans le hub (.3mf avec Georama Production, rendu 3D) ;
  - (optionnel) lit l'état des imprimantes Bambu Lab sur le réseau local ;
  - (optionnel) récupère les nouvelles commandes du site Wix.

Fichiers écrits par l'agent (un seul auteur par fichier, donc pas de conflit OneDrive) :
  agent.json, travaux-resultats.json, boite-wix.json et les images de rendu.
"""
import datetime as dt
import glob
import hashlib
import py_compile
import tempfile
import zipfile
import json
import logging
import os
import platform
import re
import shutil
import shlex
import socket
import subprocess
import sys
import threading
import time
import traceback
import unicodedata
import urllib.error
import urllib.request
from urllib.parse import urlparse, parse_qs

VERSION = '1.21.1'
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)

ACTIVES = ('nouvelle', 'approbation', 'production', 'finition')
MAX_JOURNAL = 2 * 1024 * 1024

log = logging.getLogger('agent')


def maintenant():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')


# ---------- 1.17 : codes ami (programme de parrainage) ----------
# Produit « Maquette Georama » dans Wix : le seul visé par les codes ami.
PRODUIT_MAQUETTE = '876e5d6b-9105-4109-b656-34d79524e2a5'
RABAIS_AMI = 10


def code_ami(c):
    """Même calcul que codeReference() (hub/js/donnees.js) et code_ami() (Production, fiche_reception.py)."""
    mots = str(c.get('client') or '').split() or ['AMI']
    nom = ''.join(x for x in unicodedata.normalize('NFD', mots[0]).upper() if 'A' <= x <= 'Z')[:10] or 'GEORAMA'
    h = 0
    for x in str(c.get('courriel') or c.get('client') or '').strip().lower():
        h = (h * 31 + ord(x)) % 997
    return 'AMI-%s%02d' % (nom, h % 100)


def merite_code_ami(c):
    """Vraie commande dont le client est connu. Sans courriel, attendre la finition : le code vient du courriel et
    changerait s'il était ajouté après. Les commandes payées avec un code de test sont ignorées."""
    if not c.get('numero') or not (c.get('client') or c.get('courriel')) or 'TEST' in str(c.get('coupon') or '').upper():
        return False
    if str(c['numero']).upper().startswith('TEST'):
        return False
    tardif = ('finition', 'expediee', 'livree')
    return c.get('statut') in (ACTIVES + tardif if c.get('courriel') else tardif)


def configurer_journal():
    chemin = os.path.join(ICI, 'agent.log')
    try:
        if os.path.exists(chemin) and os.path.getsize(chemin) > MAX_JOURNAL:
            os.replace(chemin, chemin + '.1')
    except OSError:
        pass
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s',
                        handlers=[logging.FileHandler(chemin, encoding='utf-8'), logging.StreamHandler(sys.stdout)])


def lire_config():
    defaut = {
        'nom': 'Ordi de la maison',
        'dossier_hub': os.path.join(os.path.expanduser('~'), 'OneDrive - Georama', '01_Direction_et_Administration', 'Hub-Georama'),
        'intervalle_secondes': 20,
        'rendu_automatique': True,
        'rendu_largeur': 1600,
        'rendu_hauteur': 1200,
        'commande_3mf': '',
        'dossier_production': os.path.join(os.path.expanduser('~'), 'OneDrive - Georama', '04_Operations_et_Ressources_Techniques',
                                           '05_Georama-production', 'georama-production'),
        'delai_apercu_minutes': 60,
        'delai_3mf_minutes': 360,
        'imprimantes': [],
        'wix_cle_api': '',
        'wix_site_id': '',
        'wix_depuis': '2026-11-01',
        'wix_minutes': 10,
        'stats_minutes': 60,
        'meta_jeton': '',
        'meta_compte': '',
    }
    chemin = os.path.join(ICI, 'config.json')
    if os.path.exists(chemin):
        with open(chemin, encoding='utf-8') as f:
            defaut.update(json.load(f))
    defaut['dossier_hub'] = os.path.expandvars(os.path.expanduser(defaut['dossier_hub']))
    defaut['dossier_production'] = os.path.expandvars(os.path.expanduser(defaut['dossier_production'] or ''))
    return defaut


def lire_json(chemin, defaut=None):
    try:
        with open(chemin, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return defaut
    except (ValueError, OSError) as e:
        log.warning('Lecture impossible de %s : %s', chemin, e)
        return defaut


def ecrire_json(chemin, items):
    tmp = chemin + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump({'items': items, 'maj': maintenant(), 'par': 'agent ' + VERSION}, f, ensure_ascii=False, indent=1)
    os.replace(tmp, chemin)


def cadre_de(c):
    """1.11 : couleur du cadre de la commande (bois, blanc, noir) ou '' sans cadre. Même règle que le hub (encadrement.js)."""
    if not c:
        return ''
    enc = c.get('encadrement') or {}
    lien = c.get('lien') or ''
    m = re.search(r'[?&]cd=(bois|blanc|noir)\b', lien)
    if m:
        return m.group(1)
    t = ' '.join(str(c.get(k) or '') for k in ('article', 'notes', 'lieu', 'options')).lower()
    t = re.sub(r'(sans|pas de|aucun)\s+cadre', '', t)
    if enc.get('actif') is not False and re.search(r'\bcadre\b', t):
        if re.search(r'cadre[^.,;·]{0,20}blanc', t):
            return 'blanc'
        if re.search(r'cadre[^.,;·]{0,20}noir', t):
            return 'noir'
        return 'bois'
    if c.get('produit') in ('gf4', 'gf6') or re.search(r'[?&]fm=gf[46]\b', lien):
        return 'bois'
    if enc.get('actif'):
        return 'bois'
    return ''


def est_gabarit(chemin):
    """1.15 : fichier du gabarit d'expédition (gabarit_<numéro>_…) : pas une plaque de la maquette."""
    return os.path.basename(chemin).lower().startswith('gabarit_')


def nom_dossier(numero):
    return ''.join(c for c in (numero or 'sans-numero') if c.isalnum() or c in '-_') or 'sans-numero'


# ---------------------------------------------------------------- Imprimantes Bambu
class Imprimante(threading.Thread):
    """Lit l'état d'une imprimante Bambu Lab en mode réseau local (MQTT, port 8883).
    Il faut l'adresse IP, le numéro de série et le code d'accès (écran de l'imprimante)."""

    def __init__(self, cfg):
        super().__init__(daemon=True)
        self.cfg = cfg
        self.etat = {'id': cfg.get('id', 'h2c'), 'connecte': False, 'vu': None}
        self.verrou = threading.Lock()

    def instantane(self):
        with self.verrou:
            return dict(self.etat)

    def lire_ams(self, p):
        """1.7 : contenu des fentes de l'AMS (bobines Bambu lues par leur puce) -> etat['ams'].
        AMS 2 Pro : unités 0 à 3 (fentes A à D) ; AMS HT : unités 128 et plus (une fente)."""
        ams = p.get('ams')
        if not isinstance(ams, dict) or not isinstance(ams.get('ams'), list):
            return
        fentes = {f['cle']: f for f in self.etat.get('ams') or []}
        for u in ams['ams']:
            try:
                uid = int(u.get('id', 0))
            except (TypeError, ValueError):
                continue
            ht = uid >= 128
            nom_u = ('AMS HT %d' % (uid - 127)) if ht else ('AMS %d' % (uid + 1))
            for t in u.get('tray') or []:
                try:
                    tid = int(t.get('id', 0))
                except (TypeError, ValueError):
                    continue
                cle = '%d-%d' % (uid, tid)
                f = fentes.get(cle) or {'cle': cle, 'fente': nom_u if ht else '%s %s' % (nom_u, 'ABCD'[tid % 4])}
                if 'tray_type' in t or 'tray_color' in t:
                    typ = (t.get('tray_type') or '').strip()
                    col = (t.get('tray_color') or '')[:6].upper()
                    f['vide'] = not typ
                    f['type'] = typ
                    f['couleur'] = ('#' + col) if (typ and len(col) == 6) else None
                    f['marque'] = (t.get('tray_sub_brands') or '').strip()
                    if t.get('remain') not in (None, -1):
                        f['reste'] = t.get('remain')
                elif len(t) <= 1 and 'vide' not in f:        # fente sans bobine (rapport complet)
                    f['vide'] = True
                fentes[cle] = f
        self.etat['ams'] = sorted(fentes.values(), key=lambda f: [int(x) for x in f['cle'].split('-')])
        self.etat['amsVu'] = maintenant()

    def run(self):
        try:
            import ssl
            import paho.mqtt.client as mqtt
        except ImportError:
            log.warning('paho-mqtt absent : état des imprimantes désactivé (relancer Installer.bat).')
            return
        serie = self.cfg['serie']

        def sur_connexion(client, *_args):
            log.info('Imprimante %s connectée.', self.etat['id'])
            client.subscribe('device/%s/report' % serie)
            client.publish('device/%s/request' % serie, json.dumps({'pushing': {'sequence_id': '0', 'command': 'pushall'}}))
            with self.verrou:
                self.etat['connecte'] = True

        def sur_message(_client, _userdata, msg):
            try:
                p = json.loads(msg.payload.decode('utf-8', 'replace')).get('print') or {}
            except ValueError:
                return
            with self.verrou:
                for cle, nom in (('gcode_state', 'etat'), ('mc_percent', 'pct'), ('mc_remaining_time', 'resteMin'),
                                 ('layer_num', 'couche'), ('total_layer_num', 'couches'), ('subtask_name', 'fichier'),
                                 ('nozzle_temper', 'buse'), ('bed_temper', 'plateau')):
                    if cle in p:
                        self.etat[nom] = p[cle]
                self.lire_ams(p)
                self.etat['vu'] = maintenant()

        def sur_deconnexion(*_args):
            with self.verrou:
                self.etat['connecte'] = False

        while True:
            try:
                try:
                    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
                except AttributeError:
                    client = mqtt.Client()
                client.username_pw_set('bblp', self.cfg['code_acces'])
                client.tls_set(cert_reqs=ssl.CERT_NONE)
                client.tls_insecure_set(True)
                client.on_connect = sur_connexion
                client.on_message = sur_message
                client.on_disconnect = sur_deconnexion
                client.connect(self.cfg['ip'], 8883, 60)
                derniere = time.time()
                client.loop_start()
                while True:
                    time.sleep(5)
                    if time.time() - derniere > 300:  # tout l'état, aux 5 minutes
                        client.publish('device/%s/request' % serie, json.dumps({'pushing': {'sequence_id': '0', 'command': 'pushall'}}))
                        derniere = time.time()
                    if not client.is_connected():
                        raise ConnectionError('déconnectée')
            except Exception as e:  # noqa: BLE001 — on réessaie toujours
                log.warning('Imprimante %s : %s. Nouvel essai dans 60 s.', self.etat['id'], e)
                with self.verrou:
                    self.etat['connecte'] = False
                try:
                    client.loop_stop()
                except Exception:  # noqa: BLE001
                    pass
                time.sleep(60)


# ---------------------------------------------------------------- Wix
SEGMENTS_LIEN = {'proprio': 'terre', 'terre': 'terre', 'chasse': 'chasse', 'peche': 'peche', 'sommet': 'sommet',
                 'randonnee': 'sommet', 'pleinair': 'sommet', 'ville': 'ville', 'entreprise': 'entreprise',
                 'agricole': 'agricole', 'champs': 'agricole', 'ferme': 'agricole'}
GAMMES_LIEN = {'boreal': 'Boréal', 'sapiniere': 'Sapinière', 'arctique': 'Arctique', 'terre': 'Terre', 'mono': 'Monochrome', 'monochrome': 'Monochrome'}


def lire_lien(lien):
    try:
        q = parse_qs(urlparse(lien).query)
    except ValueError:
        return {}
    v = lambda k: (q.get(k) or [''])[0].lower()
    fm = v('fm')
    produit = 'gf4' if fm.startswith(('508', '431')) else 'gf6' if fm.startswith(('609', '520')) else ''
    return {'segment': SEGMENTS_LIEN.get(v('p'), ''), 'gamme': GAMMES_LIEN.get(v('g'), ''), 'produit': produit}


DIAG_WIX = {}


def date_depuis(cfg):
    """Date à partir de laquelle on importe les commandes Wix. Une valeur qui n'est pas une date
    (ex. une clé collée au mauvais endroit dans Configurer) est ignorée : sinon toutes les commandes
    seraient écartées. On ne recopie jamais la valeur invalide nulle part (elle peut être secrète)."""
    v = str(cfg.get('wix_depuis') or '').strip()
    return v if re.match(r'^\d{4}-\d{2}-\d{2}$', v) else '2026-11-01'


def _montant(prix):
    """Montant d'un objet Price de Wix ({'amount': '187.50', 'formattedAmount': ...}) en nombre (0 si absent)."""
    try:
        return round(float((prix or {}).get('amount') or 0), 2)
    except (TypeError, ValueError, AttributeError):
        return 0.0


def _adresse_de(bloc):
    """Adresse propre d'un AddressWithContact de Wix (address + contactDetails), ou None si vide."""
    if not isinstance(bloc, dict):
        return None
    a = bloc.get('address') or {}
    k = bloc.get('contactDetails') or {}
    rue = a.get('streetAddress') or {}
    ligne1 = (a.get('addressLine') or a.get('addressLine1') or '').strip()
    if not ligne1 and (rue.get('number') or rue.get('name')):
        ligne1 = ' '.join(x for x in (str(rue.get('number') or '').strip(), str(rue.get('name') or '').strip()) if x)
    ligne2 = (a.get('addressLine2') or '').strip()
    if not ligne2 and rue.get('apt'):
        ligne2 = 'App. %s' % rue.get('apt')
    province = str(a.get('subdivision') or '').strip()
    if '-' in province:                       # ISO 3166-2 : « CA-QC » -> « QC »
        province = province.split('-', 1)[1]
    adr = {
        'nom': ' '.join(x for x in (k.get('firstName'), k.get('lastName')) if x).strip(),
        'entreprise': (k.get('company') or '').strip(),
        'ligne1': ligne1, 'ligne2': ligne2,
        'ville': (a.get('city') or '').strip(), 'province': province,
        'codePostal': (a.get('postalCode') or '').strip().upper(), 'pays': (a.get('country') or 'CA').strip().upper(),
        'telephone': (k.get('phone') or '').strip(),
    }
    return adr if adr['ligne1'] and (adr['ville'] or adr['codePostal']) else None


def adresse_wix(o):
    """1.8 : adresse d'expédition d'une commande Wix (eCommerce Orders v1).
    shippingInfo.logistics.shippingDestination (sauf cueillette : c'est alors l'adresse du point de cueillette),
    puis recipientInfo, puis billingInfo. Le nom ou le téléphone manquants sont repris des autres blocs."""
    log_ = ((o.get('shippingInfo') or {}).get('logistics') or {})
    blocs = []
    if not log_.get('pickupDetails'):
        blocs.append(log_.get('shippingDestination'))
    blocs += [o.get('recipientInfo'), o.get('billingInfo')]
    adr = None
    for b in blocs:
        adr = _adresse_de(b)
        if adr:
            break
    if not adr:
        return None
    for b in blocs:
        k = (b or {}).get('contactDetails') or {} if isinstance(b, dict) else {}
        if not adr['nom']:
            adr['nom'] = ' '.join(x for x in (k.get('firstName'), k.get('lastName')) if x).strip()
        if not adr['telephone']:
            adr['telephone'] = (k.get('phone') or '').strip()
    return adr


def total_wix(o):
    """1.8 : ce que le client a vraiment payé (priceSummary) : total, livraison, rabais (ex. promo -25 %), taxes."""
    p = o.get('priceSummary') or {}
    if not p:
        return {}
    cout = ((o.get('shippingInfo') or {}).get('cost') or {})
    livraison = _montant(cout.get('totalPriceBeforeTax')) if cout.get('totalPriceBeforeTax') else max(0.0, _montant(p.get('shipping')) - _montant(cout.get('discount')))
    # 1.8.1 : code promo utilisé (programme de référence AMI-…, promo), lu dans appliedDiscounts
    coupon = ''
    for d in (o.get('appliedDiscounts') or []):
        code = ((d.get('coupon') or {}).get('code') or '').strip()
        if code:
            coupon = code
            break
    return {'totalPaye': _montant(p.get('total')), 'sousTotal': _montant(p.get('subtotal')), 'livraisonPayee': round(livraison, 2),
            'rabais': _montant(p.get('discount')), 'taxesPayees': _montant(p.get('tax')), 'coupon': coupon}


def commandes_wix(cfg):
    corps = json.dumps({'search': {'cursorPaging': {'limit': 50}, 'sort': [{'fieldName': 'createdDate', 'order': 'DESC'}]}}).encode()
    cle = ''.join(ch for ch in str(cfg['wix_cle_api']) if ch.isprintable()).strip()
    req = urllib.request.Request('https://www.wixapis.com/ecom/v1/orders/search', data=corps, method='POST', headers={
        'Authorization': cle, 'wix-site-id': str(cfg['wix_site_id']).strip(), 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            donnees = json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        detail = e.read().decode('utf-8', 'replace')[:300]
        raise RuntimeError('Wix répond %s : %s' % (e.code, detail or e.reason)) from None
    sortie = []
    lues = donnees.get('orders', [])
    DIAG_WIX.clear()
    depuis = date_depuis(cfg)
    DIAG_WIX.update({'quand': maintenant(), 'lues': len(lues), 'depuis': depuis,
                     'depuis_corrige': depuis != str(cfg.get('wix_depuis') or '').strip(),
                     'numeros': [str(o.get('number', '')) for o in lues[:10]], 'ecartees': []})
    for o in lues:
        cree = o.get('createdDate', '')
        if cree[:10] < depuis:
            DIAG_WIX['ecartees'].append('%s : avant le %s' % (o.get('number'), depuis))
            continue
        if o.get('status') in ('INITIALIZED',) or o.get('archived'):
            DIAG_WIX['ecartees'].append('%s : statut %s%s' % (o.get('number'), o.get('status'), ' archivée' if o.get('archived') else ''))
            continue
        # 1.20 : paiement d'une facture du hub par lien Wix : la commande existe déjà, ce n'est pas une nouvelle vente
        noms_li = [((li.get('productName') or {}).get('original') or '') for li in o.get('lineItems', [])]
        if noms_li and all(re.match(r'Facture F-\d', n) for n in noms_li):
            DIAG_WIX['ecartees'].append('%s : paiement de la %s' % (o.get('number'), noms_li[0][:60]))
            continue
        contact = (o.get('billingInfo') or {}).get('contactDetails') or {}
        nom = ' '.join(x for x in (contact.get('firstName'), contact.get('lastName')) if x) or (o.get('buyerInfo') or {}).get('email', 'Client Wix')
        livraison = ((o.get('shippingInfo') or {}).get('title') or '').lower()
        recup = any(m in livraison for m in ('cueillette', 'récup', 'recup', 'saint-félicien', 'saint-felicien', 'pickup')) \
            or bool(((o.get('shippingInfo') or {}).get('logistics') or {}).get('pickupDetails'))
        adresse = None if recup else adresse_wix(o)
        totaux = total_wix(o)
        n_articles = len(o.get('lineItems', []))
        for i, li in enumerate(o.get('lineItems', [])):
            champs = ((li.get('catalogReference') or {}).get('options') or {}).get('customTextFields') or {}
            lien = next((str(x) for x in champs.values() if 'georama.ca/zone' in str(x)), '')
            infos = lire_lien(lien)
            nom_produit = ((li.get('productName') or {}).get('original') or '')
            options = ' '.join(((d.get('plainText') or {}).get('original') or '') + ' ' + ((d.get('colorInfo') or {}).get('original') or '')
                               for d in li.get('descriptionLines', []))
            texte = (nom_produit + ' ' + options).lower()
            produit = infos.get('produit') or ('gf6' if '24 × 30' in texte or '24 x 30' in texte else 'gf4' if '20 × 24' in texte or '20 x 24' in texte
                                               else 'essentiel' if 'essentiel' in texte else 'signature')
            prix = float(((li.get('price') or {}).get('amount')) or 0) * int(li.get('quantity') or 1)
            # 1.7.5 : carte-cadeau achetée sur le site (rien à imprimer ; le hub envoie la carte en PDF)
            carte = ((li.get('itemType') or {}).get('preset') == 'GIFT_CARD'
                     or (not lien and re.search(r'carte[- ]cadeau|gift ?card', nom_produit, re.I) is not None))
            sortie.append({
                'id': '%s-%d' % (o.get('id'), i + 1), 'wixId': o.get('id'), 'wixNumero': str(o.get('number', '')),
                'date': cree, 'client': nom, 'courriel': (o.get('buyerInfo') or {}).get('email') or contact.get('email', ''),
                'telephone': contact.get('phone', ''), 'lien': lien, 'segment': infos.get('segment') or 'terre',
                'gamme': infos.get('gamme') or 'Boréal', 'produit': produit, 'prix': round(prix, 2),
                'livraison': 'recuperation' if recup else 'postes', 'payee': o.get('paymentStatus') == 'PAID',
                'article': (nom_produit + (' · ' + options.strip() if options.strip() else ''))[:200],
                'carteCadeau': bool(carte),
                # 1.21 : accessoires de la boutique : quantité, options séparées, texte personnalisé (support de plaque)
                'quantite': int(li.get('quantity') or 1), 'nomArticle': nom_produit,
                'options': [x for x in (((d.get('plainText') or {}).get('original') or (d.get('colorInfo') or {}).get('original') or '').strip()
                                        for d in li.get('descriptionLines', [])) if x and 'georama.ca/zone' not in x],
                'texte': ' · '.join(str(x).strip() for x in champs.values() if str(x).strip() and 'georama.ca' not in str(x))[:200],
                # 1.8 : adresse d'expédition et total réellement payé de TOUTE la commande Wix (répété sur chaque article ;
                # le hub compte la livraison une seule fois et compare le paiement Wix à ce total).
                'adresse': adresse, 'articles': n_articles, **totaux,
            })
    return sortie


def cartes_cadeaux_wix(cfg):
    """1.7.5 : détail des cartes-cadeaux achetées (destinataire, expéditeur, message, 4 derniers caractères du code).
    Wix masque toujours le code complet : il n'est jamais lu ni écrit ici."""
    corps = json.dumps({'query': {'sort': [{'fieldName': 'createdDate', 'order': 'DESC'}], 'cursorPaging': {'limit': 50}}}).encode()
    cle = ''.join(ch for ch in str(cfg['wix_cle_api']) if ch.isprintable()).strip()
    req = urllib.request.Request('https://www.wixapis.com/gift-cards/v1/gift-cards/query', data=corps, method='POST', headers={
        'Authorization': cle, 'wix-site-id': str(cfg['wix_site_id']).strip(), 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        donnees = json.loads(r.read().decode('utf-8'))
    sortie = []
    for g in donnees.get('giftCards', []):
        commande = g.get('orderInfo') or {}
        if not commande.get('orderId'):
            continue
        n = g.get('notificationInfo') or {}
        dest, exp = n.get('recipient') or {}, n.get('sender') or {}
        sortie.append({
            'id': g.get('id'), 'wixId': commande.get('orderId'), 'wixNumero': str(commande.get('orderNumber', '')),
            'date': g.get('createdDate', ''), 'suffixe': g.get('codeSuffix', ''),
            'pour': dest.get('name', ''), 'pourCourriel': dest.get('email', ''),
            'de': exp.get('name', ''), 'deCourriel': exp.get('email', ''),
            'message': n.get('personalizedMessage', ''), 'envoiLe': n.get('notificationDate', ''),
            'montant': (g.get('initialValue') or {}).get('amount', ''),
        })
    return sortie


# ---------------------------------------------------------------- Agent
class Agent:
    def __init__(self, cfg):
        self.cfg = cfg
        self.hub = cfg['dossier_hub']
        self.demarre = maintenant()
        # 1.10.1 : pendant un long travail (rendu, .3mf), un fil à part garde le signal « en ligne » à jour
        self.verrou_signal = threading.RLock()
        threading.Thread(target=self.battement, daemon=True).start()
        self.imprimantes = []
        for c in cfg.get('imprimantes') or []:
            if c.get('ip') and c.get('serie') and c.get('code_acces'):
                t = Imprimante(c)
                t.start()
                self.imprimantes.append(t)
        self.resultats = {}
        self.dernier_wix = 0
        self.messages = []
        self.travail_en_cours = None
        self.besoins = {}               # 1.7 : couleurs de filament de chaque commande (rapport.json de Production)

    def chemin(self, *p):
        return os.path.join(self.hub, *p)

    def charger_resultats(self):
        d = lire_json(self.chemin('travaux-resultats.json'), {'items': []}) or {'items': []}
        self.resultats = {r['id']: r for r in d.get('items', []) if 'id' in r}

    def sauver_resultats(self):
        limite = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=60)).isoformat()
        items = [r for r in self.resultats.values() if (r.get('fin') or r.get('debut') or maintenant()) >= limite]
        ecrire_json(self.chemin('travaux-resultats.json'), items)

    def a_faire(self, t):
        """1.16.1 : un travail à exécuter : pas supprimé, pas déjà fait, et demandé il y a moins de 45 jours. Les
        résultats sont oubliés après 60 jours : sans cette limite, un vieux travail repassait pour nouveau et la
        commande était recalculée."""
        if t.get('supprime') or t['id'] in self.resultats:
            return False
        limite = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=45)).isoformat()
        return (t.get('demandeLe') or t.get('maj') or maintenant()) >= limite

    def resultat(self, rid, **champs):
        r = self.resultats.get(rid, {'id': rid})
        r.update(champs)
        r['maj'] = maintenant()
        self.resultats[rid] = r
        self.sauver_resultats()
        return r

    def menage_conflits(self):
        """v1.7.2 : supprime les copies de conflit OneDrive de agent.json (agent-<ordi>-<n>.json, créées quand deux
        agents écrivaient en même temps). Seulement ces fichiers-là, et seulement s'ils contiennent un signal d'agent."""
        if getattr(self, '_menage_fait', 0) > time.time() - 3600:
            return
        self._menage_fait = time.time()
        motif = re.compile(r'^agent-[A-Za-z0-9_.-]+\.json$')
        n = 0
        try:
            for nom in os.listdir(self.hub):
                if not motif.match(nom) or nom == 'agent-maison.json':
                    continue
                chemin = os.path.join(self.hub, nom)
                d = lire_json(chemin, {}) or {}
                items = d.get('items') if isinstance(d, dict) else None
                if not (items and isinstance(items[0], dict) and items[0].get('id') == 'maison'):
                    continue
                os.remove(chemin)
                n += 1
        except OSError as e:
            log.warning('Ménage des copies de conflit : %s', e)
        if n:
            log.info('Ménage : %d copie(s) de conflit de agent.json supprimée(s).', n)

    def battement(self):
        while True:
            time.sleep(25)
            try:
                if getattr(self, 'travail_en_cours', None):
                    self.signal()
            except Exception:  # noqa: BLE001
                log.debug('Battement : %s', traceback.format_exc())

    def signal(self):
        with self.verrou_signal:
            self._signal()

    def _signal(self):
        self.menage_conflits()
        pont = bool(self.pont())
        capacites = {'rendu': True, '3mf': pont or bool(self.cfg.get('commande_3mf')), 'apercu': pont, 'pdf': pont,
                     'gabarit': self.connait_gabarit(), 'fiche': self.connait_fiche(), 'lien3d': self.connait_lien3d(), 'reprise': self.connait_reprise(), 'facture': self.connait_facture(),
                     'specimen': bool(self.specimen()),
                     'imprimantes': bool(self.imprimantes), 'ams': bool(self.imprimantes),
                     'wix': bool(self.cfg.get('wix_cle_api') and self.cfg.get('wix_site_id')),
                     'stats_wix': bool(self.cfg.get('wix_cle_api') and self.cfg.get('wix_site_id')),
                     'meta': bool(self.cfg.get('meta_jeton') and self.cfg.get('meta_compte'))}
        item = {'id': 'maison', 'nom': self.cfg.get('nom'), 'machine': socket.gethostname(), 'systeme': platform.platform(terse=True),
                'version': VERSION, 'vu': maintenant(), 'demarre': self.demarre, 'capacites': capacites,
                'travail': self.travail_en_cours, 'imprimantes': [t.instantane() for t in self.imprimantes],
                'messages': self.messages[-5:], 'wix_diag': dict(DIAG_WIX),
                'besoins': {k: {kk: vv for kk, vv in v.items() if kk != 't'} for k, v in self.besoins.items()},
                'tranches': self.tranches(), 'tranchageProd': self.etat_tranchage(), 'verif': self.verif(), 'projets3d': self.projets3d(), 'soumissions': self.soumissions()}
        # v1.7.3 : signal dans agent-maison.json (seul l'ordi de la maison l'écrit). agent.json n'est plus écrit :
        # un vieil agent resté sur un autre ordi peut y écrire sans se battre avec celui-ci (copies de conflit).
        ecrire_json(self.chemin('agent-maison.json'), [item])

    def verif(self):
        """1.13 : pour « Valider et imprimer » du hub. Lit (sans rien écrire) commandes\\georama_<numéro>\\tranchage.json de
        Georama Production (clés etat, message, sorties) et vérifie chaque .gcode.3mf : existe, plus récent que le .3mf du
        même nom (sinon périmé). Chemins relatifs au dossier georama-production, avec des barres obliques inverses."""
        if time.time() - getattr(self, 'verif_lu', 0) < 20:
            return getattr(self, 'verif_dernier', {})
        self.verif_lu = time.time()
        racine = self.cfg.get('dossier_production') or ''
        prod = os.path.join(racine, 'commandes')
        out = {}
        if not racine or not os.path.isdir(prod):
            self.verif_dernier = out
            return out
        dossiers = sorted(glob.glob(os.path.join(prod, 'georama_*')), key=lambda d: os.path.getmtime(d), reverse=True)[:40]
        for d in dossiers:
            num = os.path.basename(d)[len('georama_'):]
            if time.time() - os.path.getmtime(d) > 45 * 86400:
                continue
            info = lire_json(os.path.join(d, 'tranchage.json'), None)
            e = {'etat': 'absent', 'message': '', 'sorties': []}
            if isinstance(info, dict):
                e['etat'] = str(info.get('etat') or 'inconnu')
                e['message'] = str(info.get('message') or '')[:300]
            # Fichiers attendus : sorties de tranchage.json (texte ou objet), sinon georama_<numéro>.gcode.3mf
            noms = []
            for x in (info.get('sorties') if isinstance(info, dict) else None) or []:
                if isinstance(x, dict):
                    x = x.get('fichier') or x.get('chemin') or x.get('gcode') or x.get('nom') or ''
                x = os.path.basename(str(x).replace('\\', '/'))
                if x and not x.lower().endswith('.gcode.3mf'):
                    x = x + '.gcode.3mf' if not x.lower().endswith('.3mf') else x[:-4] + '.gcode.3mf'
                if x and x not in noms:
                    noms.append(x)
            if not noms:
                noms = sorted(os.path.basename(f) for f in glob.glob(os.path.join(d, '*.gcode.3mf'))) or ['georama_%s.gcode.3mf' % num]
            for n in noms:
                g = os.path.join(d, n)
                source = os.path.join(d, n[:-len('.gcode.3mf')] + '.3mf')
                existe = os.path.isfile(g)
                le = dt.datetime.fromtimestamp(os.path.getmtime(g), dt.timezone.utc).isoformat(timespec='seconds') if existe else ''
                perime = bool(existe and os.path.isfile(source) and os.path.getmtime(source) > os.path.getmtime(g) + 1)
                m = re.search(r'_([A-Z]\d+)\.gcode\.3mf$', n)
                out_s = {'fichier': n, 'rel': os.path.relpath(g, racine).replace('/', '\\'), 'plaque': m.group(1) if m else '',
                         'existe': existe, 'perime': perime, 'le': le, 'mo': round(os.path.getsize(g) / 1048576) if existe else 0}
                e['sorties'].append(out_s)
            out[num] = e
        self.verif_dernier = out
        return out

    def etat_tranchage(self):
        """1.11 : état du tranchage selon Georama Production (http://127.0.0.1:8765/api/tranchage), tel quel et abrégé."""
        if time.time() - getattr(self, 'tranchage_lu', 0) < 20:
            return getattr(self, 'tranchage_dernier', None)
        self.tranchage_lu = time.time()
        try:
            with urllib.request.urlopen('http://127.0.0.1:8765/api/tranchage', timeout=2) as r:
                d = json.loads(r.read().decode('utf-8', 'replace') or 'null')
            txt = json.dumps(d, ensure_ascii=False)
            self.tranchage_dernier = d if len(txt) < 4000 else {'abrege': txt[:4000]}
        except Exception:  # noqa: BLE001
            self.tranchage_dernier = None
        return self.tranchage_dernier

    def tranches(self):
        """1.10 : fichiers tranchés (.gcode.3mf) des 14 derniers jours dans les dossiers des commandes, pour que le hub
        sonne quand un tranchage finit. Un fichier modifié il y a moins de 30 s est peut-être encore en écriture : ignoré."""
        out = []
        maintenant_s = time.time()
        sources = [(f, os.path.basename(os.path.dirname(f)), 'hub') for f in glob.glob(self.chemin('commandes', '*', '*.gcode.3mf'))]
        # 1.11.1 : là où Georama Production tranche (commandes\georama_<numéro>\…, sous-dossiers compris)
        prod = os.path.join(self.cfg.get('dossier_production') or '', 'commandes')
        if self.cfg.get('dossier_production') and os.path.isdir(prod):
            for d in glob.glob(os.path.join(prod, 'georama_*')):
                num = os.path.basename(d)[len('georama_'):]
                sources += [(f, num, 'production') for f in glob.glob(os.path.join(d, '**', '*.gcode.3mf'), recursive=True)]
        vus = set()
        for f, num, ou in sources:
            try:
                t = os.path.getmtime(f)
                taille = os.path.getsize(f)
            except OSError:
                continue
            if maintenant_s - t < 30 or maintenant_s - t > 14 * 86400 or (num, os.path.basename(f)) in vus:
                continue
            vus.add((num, os.path.basename(f)))
            out.append({'num': num, 'fichier': os.path.basename(f), 'ou': ou, 'mo': round(taille / 1048576),
                        'le': dt.datetime.fromtimestamp(t, dt.timezone.utc).isoformat(timespec='seconds')})
        out.sort(key=lambda x: x['le'], reverse=True)
        return out[:30]

    def commandes(self):
        d = lire_json(self.chemin('commandes.json'), {'items': []}) or {'items': []}
        return [c for c in d.get('items', []) if not c.get('supprime')]

    def dossiers_commandes(self, cmds):
        for c in cmds:
            if c.get('statut') in ACTIVES and c.get('numero'):
                os.makedirs(self.chemin('commandes', nom_dossier(c['numero'])), exist_ok=True)

    def rendre(self, chemin_3mf, rid=None, cmd=None):
        from rendu3mf import rendre_fichier
        nom = os.path.basename(chemin_3mf)
        sortie = os.path.splitext(chemin_3mf)[0] + '-rendu.png'
        rid = rid or 'auto-' + nom_dossier(os.path.basename(os.path.dirname(chemin_3mf))) + '-' + nom_dossier(os.path.splitext(nom)[0])
        self.travail_en_cours = 'Rendu 3D de ' + nom
        self.signal()
        self.resultat(rid, type='rendu', statut='en_cours', debut=maintenant(), commande=cmd, message='Rendu de ' + nom)
        t0 = time.time()
        try:
            info = rendre_fichier(chemin_3mf, sortie, self.cfg.get('rendu_largeur', 1600), self.cfg.get('rendu_hauteur', 1200))
            self.resultat(rid, statut='fait', fin=maintenant(), fichiers=[info['fichier']],
                          message='%s : %s pièces, %s triangles, %d s' % (nom, info['pieces'], f"{info['triangles']:,}".replace(',', ' '), time.time() - t0))
            log.info('Rendu fait : %s', sortie)
        except Exception as e:  # noqa: BLE001
            log.error('Rendu impossible pour %s : %s', chemin_3mf, traceback.format_exc())
            self.resultat(rid, statut='erreur', fin=maintenant(), message='Rendu impossible : %s' % e)
        finally:
            self.travail_en_cours = None
        if not nom.lower().endswith('.gcode.3mf'):
            self.rendu_cadre(chemin_3mf)

    def commande_du_dossier(self, dossier):
        num = os.path.basename(dossier.rstrip('/\\'))
        return next((c for c in self.commandes() if nom_dossier(c.get('numero')) == num), None)

    def rendu_cadre(self, chemin_3mf):
        """1.11 : la maquette dans son cadre (couleur de la commande), en image à côté du rendu : <nom>-cadre.png."""
        c = self.commande_du_dossier(os.path.dirname(chemin_3mf))
        cle = cadre_de(c)
        if not cle:
            return None
        sortie = os.path.splitext(chemin_3mf)[0] + '-cadre.png'
        try:
            if os.path.exists(sortie) and os.path.getmtime(sortie) >= os.path.getmtime(chemin_3mf):
                return sortie
            from rendu3mf import rendre_fichier_cadre
            enc = (c or {}).get('encadrement') or {}
            lire = lambda k, d: float(str(enc.get(k) or d).replace(',', '.'))
            self.travail_en_cours = 'Rendu avec cadre de ' + os.path.basename(chemin_3mf)
            rendre_fichier_cadre(chemin_3mf, sortie, cle, self.cfg.get('rendu_largeur', 1600), self.cfg.get('rendu_hauteur', 1200),
                                 feuillure=lire('feuillure', 5), profondeur=lire('profondeur', 5), jeu=lire('jeu', 1))
            log.info('Rendu avec cadre (%s) : %s', cle, sortie)
            return sortie
        except Exception:  # noqa: BLE001
            log.error('Rendu avec cadre impossible pour %s : %s', chemin_3mf, traceback.format_exc())
            return None
        finally:
            self.travail_en_cours = None

    def page_cadre_pdf(self, dossier, nom_pdf, c):
        """1.11 : ajoute au PDF client une page « Votre maquette dans son cadre » (rendu 3D avec le cadre).
        Retourne une phrase pour le message du travail."""
        cle = cadre_de(c)
        if not cle or not nom_pdf.lower().endswith('.pdf'):
            return ''
        chemin = os.path.join(dossier, nom_pdf)
        modeles = sorted((f for f in glob.glob(os.path.join(dossier, '*.3mf')) if not f.lower().endswith('.gcode.3mf')
                          and not est_gabarit(f)), key=os.path.getmtime)
        if not modeles:
            return ' Vue avec cadre : pas encore de .3mf (elle viendra avec le PDF refait après le .3mf).'
        image = self.rendu_cadre(modeles[-1])
        if not image:
            return ''
        try:
            from PIL import Image, ImageDraw, ImageFont
            from pypdf import PdfReader, PdfWriter
        except ImportError:
            return ' Vue avec cadre non ajoutée au PDF : relancer Installer.bat (pypdf et Pillow).'
        try:
            lecteur = PdfReader(chemin)
            if (lecteur.metadata or {}).get('/GeoramaCadre'):
                return ''
            boite = lecteur.pages[0].mediabox
            dpi = 200
            W, H = int(float(boite.width) / 72 * dpi), int(float(boite.height) / 72 * dpi)
            page = Image.new('RGB', (W, H), (255, 255, 255))
            d = ImageDraw.Draw(page)

            def police(taille, gras=False):
                for f in (('segoeuib.ttf', 'arialbd.ttf') if gras else ('segoeui.ttf', 'arial.ttf')):
                    for rep_ in (os.path.join(os.environ.get('WINDIR', 'C:\\Windows'), 'Fonts'), '/usr/share/fonts/truetype/dejavu'):
                        try:
                            return ImageFont.truetype(os.path.join(rep_, f), taille)
                        except OSError:
                            continue
                for f in ('DejaVuSans-Bold.ttf' if gras else 'DejaVuSans.ttf',):
                    try:
                        return ImageFont.truetype(f, taille)
                    except OSError:
                        pass
                return ImageFont.load_default()
            marge = int(W * 0.07)
            d.text((marge, marge), 'Votre maquette dans son cadre', fill=(29, 36, 32), font=police(int(H * 0.035), True))
            noms = {'bois': 'bois pâle', 'blanc': 'blanc', 'noir': 'noir'}
            d.text((marge, marge + int(H * 0.05)), 'Simulation 3D · cadre %s, moulure de 30 × 18 mm · %s' % (noms.get(cle, cle), c.get('numero') or ''),
                   fill=(90, 96, 92), font=police(int(H * 0.018)))
            img = Image.open(image).convert('RGB')
            haut = marge + int(H * 0.09)
            dispo_l, dispo_h = W - 2 * marge, H - haut - marge - int(H * 0.06)
            k = min(dispo_l / img.width, dispo_h / img.height)
            img = img.resize((int(img.width * k), int(img.height * k)), Image.LANCZOS)
            page.paste(img, ((W - img.width) // 2, haut))
            d.text((marge, H - marge - int(H * 0.03)), 'Simulation : la couleur et le fil du bois réels varient légèrement. La carte est ajustée à votre cadre.',
                   fill=(120, 124, 120), font=police(int(H * 0.014)))
            tmp_page = chemin + '.page.pdf'
            page.save(tmp_page, 'PDF', resolution=dpi)
            ecrivain = PdfWriter(clone_from=lecteur)
            ecrivain.append(tmp_page)
            ecrivain.add_metadata({'/GeoramaCadre': cle})
            tmp = chemin + '.tmp'
            with open(tmp, 'wb') as f:
                ecrivain.write(f)
            os.replace(tmp, chemin)
            os.remove(tmp_page)
            log.info('Page « maquette dans son cadre » ajoutée : %s', chemin)
            return ' Page « Votre maquette dans son cadre » ajoutée (cadre %s).' % noms.get(cle, cle)
        except Exception as e:  # noqa: BLE001
            log.error('Page cadre du PDF : %s', traceback.format_exc())
            return ' Vue avec cadre non ajoutée au PDF (%s).' % e

    def rendus_automatiques(self):
        if not self.cfg.get('rendu_automatique', True):
            return
        for f in sorted(glob.glob(self.chemin('commandes', '*', '*.3mf'))):
            if f.lower().endswith('.gcode.3mf') or est_gabarit(f):
                continue   # 1.11.1 : fichier tranché (G-code), pas de rendu ; 1.15 : ni pour le gabarit d'expédition
            png = os.path.splitext(f)[0] + '-rendu.png'
            try:
                if os.path.exists(png) and os.path.getmtime(png) >= os.path.getmtime(f):
                    continue
                if time.time() - os.path.getmtime(f) < 30:  # fichier peut-être en cours de copie
                    continue
            except OSError:
                continue
            self.rendre(f, cmd=os.path.basename(os.path.dirname(f)))
            return  # un rendu par tour : le signal « en ligne » reste à jour

    def travaux(self, cmds):
        d = lire_json(self.chemin('travaux.json'), {'items': []}) or {'items': []}
        par_id = {c['id']: c for c in cmds}
        for t in sorted(d.get('items', []), key=lambda x: x.get('demandeLe', '')):
            if not self.a_faire(t):
                continue
            if t.get('type') == 'vider-entonnoir':
                self.vider_entonnoir(t)
                return
            if t.get('type') == 'suivi-wix':
                self.suivi_wix(t, par_id.get(t.get('commande')) or {})
                return
            if t.get('type') == 'lien3d':                  # 1.18 : lien 3D pour le client (Production 5.55), avec ou sans commande
                self.lien3d(t)
                return
            if t.get('type') == 'reprise':                 # 1.19 : soumission acceptée -> commande (Production 5.56)
                self.reprise(t, par_id.get(t.get('commande')) or {})
                return
            c = par_id.get(t.get('commande')) or {}
            dossier = self.chemin('commandes', nom_dossier(c.get('numero') or t.get('numero')))
            os.makedirs(dossier, exist_ok=True)
            if t.get('type') == 'facture':                 # 1.20 : facture au client (Production 5.84)
                self.facture(t, c, dossier)
                return
            if t.get('type') == 'rendu':
                fichiers = sorted(f for f in glob.glob(os.path.join(dossier, '*.3mf')) if not est_gabarit(f))
                if not fichiers:
                    self.resultat(t['id'], type='rendu', statut='erreur', commande=t.get('commande'), debut=maintenant(), fin=maintenant(),
                                  message='Aucun .3mf dans le dossier de la commande. Dépose-le dans OneDrive (commandes/%s) ou demande le .3mf.' % os.path.basename(dossier))
                    return
                for i, f in enumerate(fichiers):
                    self.rendre(f, rid=t['id'] if i == 0 else t['id'] + '-' + str(i + 1), cmd=t.get('commande'))
                return
            if t.get('type') == 'gabarit':                 # 1.15 : gabarit d'expédition (Production 5.03)
                if not self.connait_gabarit():
                    self.resultat(t['id'], type='gabarit', statut='erreur', commande=t.get('commande'), debut=maintenant(), fin=maintenant(),
                                  message='Georama Production ne fait pas encore le gabarit d’expédition (il faut la version 5.03 ou plus).')
                    return
                self.lancer_production(t, c, dossier)
                return
            if t.get('type') == 'fiche':                   # 1.16 : fiche de réception glissée dans la boîte (Production 5.06)
                if not self.connait_fiche():
                    self.resultat(t['id'], type='fiche', statut='erreur', commande=t.get('commande'), debut=maintenant(), fin=maintenant(),
                                  message='Georama Production ne fait pas encore la fiche de réception (il faut la version 5.06 ou plus).')
                    return
                self.lancer_production(t, c, dossier)
                return
            if t.get('type') in ('apercu', 'pdf') or (t.get('type') == '3mf' and self.pont()):
                self.lancer_production(t, c, dossier)
                return
            if t.get('type') == '3mf':
                self.produire_3mf(t, c, dossier)
                return
            self.resultat(t['id'], statut='erreur', debut=maintenant(), fin=maintenant(), message='Travail inconnu : %s' % t.get('type'))
            return

    def pont(self):
        """Georama Production avec son pont produire_hub.py (v2) : (python, script) ou None."""
        d = self.cfg.get('dossier_production') or ''
        py = os.path.join(d, '.venv', 'Scripts', 'python.exe') if os.name == 'nt' else os.path.join(d, '.venv', 'bin', 'python')
        script = os.path.join(d, 'produire_hub.py')
        return (py, script) if d and os.path.exists(py) and os.path.exists(script) else None

    def connait_gabarit(self):
        """1.15 : produire_hub.py de Production sait faire le gabarit d'expédition (option --gabarit-json)."""
        pt = self.pont()
        if not pt:
            return False
        try:
            with open(pt[1], encoding='utf-8', errors='replace') as f_:
                return '--gabarit-json' in f_.read()
        except OSError:
            return False

    def connait_fiche(self):
        """1.16 : produire_hub.py de Production sait faire la fiche de réception (--mode fiche)."""
        pt = self.pont()
        if not pt:
            return False
        try:
            with open(pt[1], encoding='utf-8', errors='replace') as f_:
                return 'def faire_fiche' in f_.read()
        except OSError:
            return False

    def connait_lien3d(self):
        """1.18 : produire_hub.py de Production sait mettre une maquette 3D en ligne (--mode lien3d)."""
        pt = self.pont()
        if not pt:
            return False
        try:
            with open(pt[1], encoding='utf-8', errors='replace') as f_:
                return 'def faire_lien3d' in f_.read()
        except OSError:
            return False

    def projets3d(self):
        """1.18 : projets de Georama Production qui ont une vue 3D (sauf les essais et les Éditions), les plus récents d'abord, avec leur
        lien client s'il existe. Désignés par leur dossier : les numéros S-… de Production et du hub ne correspondent pas."""
        if not self.connait_lien3d():
            return []
        racine = os.path.join(self.cfg.get('dossier_production') or '', 'commandes')
        cache = self.__dict__.setdefault('_cache3d', {})
        out = []
        try:
            noms = os.listdir(racine)
        except OSError:
            return []
        repris = {(lire_json(f, {}) or {}).get('de') for f in glob.glob(os.path.join(racine, 'georama_*', 'reprise.json'))}
        for nom in noms:
            if not re.match(r'georama_[\w\-]+$', nom) or nom.lower().startswith(('georama_test', 'georama_edition')):
                continue
            d = os.path.join(racine, nom)
            try:
                src = os.path.getmtime(os.path.join(d, 'apercu3d.json'))
            except OSError:
                continue
            if nom in repris:                              # 1.19 : le projet continue dans sa commande
                continue
            dates = [src]
            for f in ('lien3d.json', 'soumission.json', 'parametres.json'):
                try:
                    dates.append(os.path.getmtime(os.path.join(d, f)))
                except OSError:
                    dates.append(0)
            if cache.get(nom, (None,))[0] != dates:
                lien, soum, par = (lire_json(os.path.join(d, f), {}) or {} for f in ('lien3d.json', 'soumission.json', 'parametres.json'))
                titre = str(lien.get('titre') or soum.get('projet') or (par.get('commande') or {}).get('client') or '').strip()
                p = {'dossier': nom, 'titre': titre[:120], 'calcul': dt.datetime.fromtimestamp(src, dt.timezone.utc).isoformat(timespec='seconds')}
                if lien.get('url'):
                    p.update(url=lien['url'], publie=lien.get('date'), a_jour=abs(src - (lien.get('source') or 0)) < 2)
                cache[nom] = (dates, p)
            out.append((src, cache[nom][1]))
        return [p for _, p in sorted(out, key=lambda x: -x[0])[:40]]

    def connait_reprise(self):
        """1.19 : produire_hub.py de Production sait donner ses soumissions et rattacher un projet à une commande."""
        pt = self.pont()
        if not pt:
            return False
        try:
            with open(pt[1], encoding='utf-8', errors='replace') as f_:
                return 'def faire_reprise' in f_.read()
        except OSError:
            return False

    def appeler_production(self, args, delai):
        """1.19 : lance produire_hub.py et rend (code, résultat, erreurs)."""
        py, script = self.pont()
        p = subprocess.run([py, script, *args], capture_output=True, text=True, timeout=delai, encoding='utf-8', errors='replace',
                           cwd=os.path.dirname(script), env=dict(os.environ, PYTHONUTF8='1'),
                           creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        res = {}
        for ligne in (p.stdout or '').splitlines():
            if ligne.startswith('##RESULTAT '):
                try:
                    res = json.loads(ligne[len('##RESULTAT '):])
                except ValueError:
                    pass
        return p.returncode, res, p.stderr or ''

    def soumissions(self):
        """1.19 : soumissions faites dans Georama Production, pour le bouton « Client a accepté » du hub. Relues seulement
        quand un fichier a changé ; en cas de pépin, la dernière liste reste et l'essai reprend 5 minutes plus tard."""
        if not self.connait_reprise():
            return []
        racine = os.path.join(self.cfg.get('dossier_production') or '', 'commandes')
        etat = []
        for motif in ('soumission.json', 'reprise.json'):
            for f in glob.glob(os.path.join(racine, 'georama_*', motif)):
                for g in (f, *(os.path.join(os.path.dirname(f), n) for n in ('parametres.json', 'rapport.json', 'rapport_rapide.json'))):
                    try:
                        etat.append((g, os.path.getmtime(g)))
                    except OSError:
                        pass
        etat.sort()
        if etat == getattr(self, '_soum_etat', None) or time.time() < getattr(self, '_soum_attente', 0):
            return getattr(self, '_soum', [])
        try:
            code, res, err = self.appeler_production(['--mode', 'soumissions'], 60)
            if code or not isinstance(res.get('soumissions'), list):
                raise RuntimeError(res.get('message') or err[-300:] or 'réponse vide')
            self._soum, self._soum_etat = res['soumissions'][:60], etat
        except Exception as e:  # noqa: BLE001
            self._soum_attente = time.time() + 300
            log.warning('Soumissions de Production : %s', e)
        return getattr(self, '_soum', [])

    def reprise(self, t, c):
        """1.19 : copie le projet de la soumission acceptée sous le numéro de la commande du hub. Aucun calcul."""
        base = {'type': 'reprise', 'commande': t.get('commande'), 'debut': maintenant()}
        num = c.get('numero') or t.get('numero') or ''        # le numéro du hub peut avoir changé (doublon corrigé)
        if not self.connait_reprise():
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Georama Production ne sait pas encore rattacher une soumission (il faut la version 5.56 ou plus).', **base)
            return
        self.travail_en_cours = 'Projet de ' + num
        self.resultat(t['id'], statut='en_cours', message='Projet de Production en cours de rattachement…', **base)
        self.signal()
        try:
            code, res, err = self.appeler_production(['--mode', 'reprise', '--dossier', str((t.get('options') or {}).get('dossier') or ''),
                                                      '--numero=' + num, '--client=' + str(c.get('client') or '')], 15 * 60)
            fait = code == 0 and res.get('statut') == 'fait'
            if not fait:
                log.error('Reprise arrêtée, code %s : %s', code, err[-2000:])
            self.resultat(t['id'], statut='fait' if fait else 'erreur', fin=maintenant(), pret3mf=bool(res.get('pret3mf')),
                          message=res.get('message') or ('Fait.' if fait else 'Projet non rattaché : Georama Production s’est arrêté.'))
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Projet non rattaché : %s' % e)
        finally:
            self.travail_en_cours = None

    def connait_facture(self):
        """1.20 : produire_hub.py de Production sait faire une facture (Production 5.84)."""
        pt = self.pont()
        if not pt:
            return False
        try:
            with open(pt[1], encoding='utf-8', errors='replace') as f_:
                return 'def faire_facture' in f_.read()
        except OSError:
            return False

    def specimen(self):
        """1.20 : spécimen de chèque le plus récent du dossier factures (présence seulement ; le contenu n'est jamais lu ici)."""
        l = [f for e in ('pdf', 'png', 'jpg', 'jpeg') for f in glob.glob(self.chemin('factures', 'specimen-cheque*.' + e))]
        return max(l, key=os.path.getmtime) if l else ''

    def facture(self, t, c, dossier):
        """1.20 : facture PDF. Carte : lien de paiement Wix (une seule utilisation, réutilisé si le montant ne change pas).
        Virement bancaire : le spécimen de chèque est ajouté à la fin. Rien n'est envoyé au client."""
        import stats
        opt = t.get('options') or {}
        champs = dict(opt.get('champs') or {})
        num_f = str(champs.get('facture') or '')
        base = {'type': 'facture', 'commande': t.get('commande'), 'debut': maintenant()}
        self.travail_en_cours = 'Facture ' + num_f
        self.resultat(t['id'], statut='en_cours', message='Facture en préparation…', **base)
        self.signal()
        try:
            if not self.connait_facture():
                raise RuntimeError('il faut Georama Production 5.84 ou plus')
            champs['numero'] = c.get('numero') or champs.get('numero') or ''     # numéro du hub parfois corrigé (doublon)
            racine = os.path.join(self.cfg.get('dossier_production') or '', 'commandes')
            projet = 'georama_' + re.sub(r'[^\w\-]', '_', champs['numero'])
            if not os.path.exists(os.path.join(racine, projet, 'soumission.json')) and re.fullmatch(r'georama_[\w\-]+', str(opt.get('dossier') or '')):
                projet = opt['dossier']

            def production(plus):
                code, res, err = self.appeler_production(['--mode', 'facture', '--dossier', projet, '--sortie', dossier,
                                                          '--facture-json', json.dumps(dict(champs, **plus))], 180)
                if code or res.get('statut') != 'fait':
                    log.error('Facture arrêtée, code %s : %s', code, err[-2000:])
                    raise RuntimeError(res.get('message') or 'Georama Production s’est arrêté')
                return res
            plus, note, specimen = {}, '', None
            modes = champs.get('modes') or []
            if 'virement' in modes and not opt.get('specimen'):
                specimen = self.specimen()
                if not specimen:
                    raise RuntimeError('spécimen de chèque manquant')
            elif 'virement' in modes:
                rel = str(opt.get('specimen') or '').replace('\\', '/')
                if not re.fullmatch(r'factures/specimen-cheque[^/\\:]*\.(pdf|jpg|jpeg|png)', rel, re.I):
                    raise RuntimeError('spécimen de chèque manquant')
                specimen = self.chemin(*rel.split('/'))
                if not os.path.exists(specimen):
                    raise RuntimeError('le spécimen de chèque n’est pas encore arrivé dans OneDrive : réessaie dans une minute')
            if 'carte' in modes:
                montant = production({'calcul_seul': True})
                plus['lien'], note = self.lien_paiement(stats, num_f, montant['montant'], montant['libelle'], str(champs.get('projet') or ''))
            res = production(plus)
            if specimen:
                self.ajouter_specimen(os.path.join(dossier, res['nom']), specimen)
            self.resultat(t['id'], statut='fait', fin=maintenant(), fichiers=[res['nom']], montant=res['montant'],
                          message='Facture prête.' + note)
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Facture non faite : %s' % e)
        finally:
            self.travail_en_cours = None

    def lien_paiement(self, stats, num_f, montant, libelle, projet):
        """1.20 : (adresse, note). Garde les liens dans factures/liens-wix.json pour ne jamais en créer deux pour le même montant."""
        if not (self.cfg.get('wix_cle_api') and self.cfg.get('wix_site_id')):
            raise RuntimeError('Wix n’est pas branché sur l’ordi de la maison')
        fichier = self.chemin('factures', 'liens-wix.json')
        liens = {x['id']: x for x in (lire_json(fichier, {'items': []}) or {}).get('items') or [] if x.get('id')}
        vieux, note = liens.get(num_f), ''
        try:
            etat = ''
            if vieux:
                etat = (stats.wix(self.cfg, 'GET', '/payment-links/v1/payment-links/' + vieux['lien_id']).get('paymentLink') or {}).get('status') or ''
                if etat == 'ACTIVE' and vieux.get('montant') == montant and vieux.get('libelle') == libelle:
                    return vieux['url'], ''
                if etat == 'PAID' and vieux.get('libelle') == libelle:
                    raise RuntimeError('ce lien est déjà payé : note le paiement dans la commande avant de refaire la facture')
                if etat == 'ACTIVE':                       # montant changé : l'ancien lien ne doit plus pouvoir être payé
                    stats.wix(self.cfg, 'POST', '/payment-links/v1/payment-links/' + vieux['lien_id'] + '/deactivate', {})
                    note = ' L’ancien lien de paiement est fermé : envoie la nouvelle facture au client.'
            titre = 'Facture %s · %s' % (num_f, libelle)
            p = stats.wix(self.cfg, 'POST', '/payment-links/v1/payment-links', {'paymentLink': {
                'title': titre, 'description': ('Maquette Georama. ' + projet)[:600], 'currency': 'CAD', 'type': 'ECOM', 'paymentsLimit': 1,
                'ecomPaymentLink': {'lineItems': [{'type': 'CUSTOM', 'customItem': {'name': titre, 'quantity': 1, 'price': '%.2f' % montant}}]}}}).get('paymentLink') or {}
        except RuntimeError as e:
            if '403' in str(e):
                raise RuntimeError('Wix refuse : ajoute la permission « Liens de paiement » (Paylinks) à la clé API du hub, ou décoche « Carte »') from None
            raise
        url = ((p.get('links') or {}).get('url') or {}).get('url') or ''
        if p.get('id'):
            liens[num_f] = {'id': num_f, 'lien_id': p['id'], 'url': url, 'montant': montant, 'libelle': libelle, 'cree': maintenant()}
            os.makedirs(os.path.dirname(fichier), exist_ok=True)
            ecrire_json(fichier, list(liens.values()))
        if not url.startswith('https://'):
            raise RuntimeError('Wix n’a pas donné l’adresse du lien de paiement')
        return url, note

    @staticmethod
    def ajouter_specimen(pdf, specimen):
        """1.20 : spécimen de chèque en dernière page. Le contenu n'est ni lu ni noté dans le journal."""
        from io import BytesIO
        from pypdf import PdfReader, PdfWriter
        if specimen.lower().endswith('.pdf'):
            pages = PdfReader(specimen).pages[:1]
        else:
            from PIL import Image, ImageOps
            im = ImageOps.exif_transpose(Image.open(specimen)).convert('RGB')
            im.thumbnail((1500, 1900))
            page = Image.new('RGB', (1700, 2200), (255, 255, 255))      # lettre, 200 ppp
            page.paste(im, ((1700 - im.width) // 2, 150))
            tampon = BytesIO()
            page.save(tampon, 'PDF', resolution=200)
            tampon.seek(0)
            pages = PdfReader(tampon).pages
        w = PdfWriter()
        for p in list(PdfReader(pdf).pages) + list(pages):
            w.add_page(p)
        with open(pdf + '.tmp', 'wb') as f:
            w.write(f)
        os.replace(pdf + '.tmp', pdf)

    def lien3d(self, t):
        """1.18 : crée, met à jour ou retire le lien 3D d'un projet de Production. Aucun calcul de maquette."""
        opt = t.get('options') or {}
        base = {'type': 'lien3d', 'commande': t.get('commande'), 'debut': maintenant()}
        if not self.connait_lien3d():
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Georama Production ne fait pas encore le lien 3D (il faut la version 5.55 ou plus).', **base)
            return
        py, script = self.pont()
        args = [py, script, '--mode', 'lien3d', '--dossier', str(opt.get('dossier') or '')]
        args += ['--retirer'] if opt.get('retirer') else ['--titre=' + str(opt.get('titre') or '')]
        self.travail_en_cours = 'Lien 3D'
        self.resultat(t['id'], statut='en_cours', message='Lien 3D en préparation…', **base)
        self.signal()
        try:
            p = subprocess.run(args, capture_output=True, text=True, timeout=15 * 60, encoding='utf-8', errors='replace',
                               cwd=os.path.dirname(script), env=dict(os.environ, PYTHONUTF8='1'),
                               creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            res = {}
            for ligne in (p.stdout or '').splitlines():
                if ligne.startswith('##RESULTAT '):
                    try:
                        res = json.loads(ligne[len('##RESULTAT '):])
                    except ValueError:
                        pass
            fait = p.returncode == 0 and res.get('statut') == 'fait'
            if not fait:
                log.error('Lien 3D arrêté, code %s : %s', p.returncode, (p.stderr or '')[-2000:])
            self.resultat(t['id'], statut='fait' if fait else 'erreur', fin=maintenant(),
                          message=res.get('message') or ('Fait.' if fait else 'Lien 3D : Georama Production s’est arrêté.'))
        except subprocess.TimeoutExpired:
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Lien 3D : trop long, arrêté après 15 minutes.')
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Lien 3D : lancement impossible : %s' % e)
        finally:
            self.travail_en_cours = None

    def lancer_production(self, t, c, dossier):
        """Aperçu rapide, .3mf, PDF client ou gabarit avec Georama Production (gamme et format choisis dans le hub)."""
        mode = t.get('type')
        noms = {'apercu': 'Aperçu rapide', '3mf': 'Production du .3mf', 'pdf': 'PDF client', 'gabarit': 'Gabarit d’expédition',
                'fiche': 'Fiche de réception'}
        lien = t.get('lien') or c.get('lien') or ''
        if not lien and mode not in ('gabarit', 'fiche'):
            self.resultat(t['id'], type=mode, statut='erreur', commande=t.get('commande'), debut=maintenant(), fin=maintenant(),
                          message='La commande n\u2019a pas de lien de zone.')
            return
        py, script = self.pont()
        opt = t.get('options') or {}
        args = [py, script, '--mode', mode, '--lien', lien, '--numero', c.get('numero') or t.get('numero') or '',
                '--sortie', dossier, '--client', c.get('client') or '']
        if mode == 'gabarit':                              # 1.15 : mesures de la boîte et du cadre, entrées dans le hub
            args += ['--gabarit-json', json.dumps(opt.get('gabarit') or {})]
        if opt.get('gamme') and mode not in ('gabarit', 'fiche'):
            args += ['--gamme', str(opt['gamme'])]
        if opt.get('format') and mode not in ('gabarit', 'fiche'):
            args += ['--format', str(opt['format'])]
        # 1.14 : imprimante choisie dans le hub (h2c, h3c), seulement si produire_hub.py la connaît (Production 4.94)
        if opt.get('imprimante') in ('h2c', 'h3c') and mode in ('3mf', 'apercu'):
            try:
                with open(script, encoding='utf-8', errors='replace') as f_:
                    connait_imp = '--imprimante' in f_.read()
            except OSError:
                connait_imp = False
            if connait_imp:
                args += ['--imprimante', opt['imprimante']]
            elif opt['imprimante'] != 'h2c':
                log.warning('produire_hub.py de Production ne connaît pas --imprimante : .3mf préparé pour la H2C')
        # 1.9 : mesures du cadre de la commande (bordure, brim), calculées dans le hub (section Encadrement)
        if isinstance(opt.get('cadre'), dict) and opt['cadre'].get('mesure') and mode in ('3mf', 'apercu'):
            try:
                with open(script, encoding='utf-8', errors='replace') as f_:
                    connait = '--cadre-json' in f_.read()
            except OSError:
                connait = False
            if connait:
                args += ['--cadre-json', json.dumps(opt['cadre'])]
            else:
                log.warning('produire_hub.py de Production ne connaît pas --cadre-json : mesures du cadre non envoyées')
        self.travail_en_cours = noms.get(mode, mode) + ' de ' + (c.get('numero') or '')
        self.resultat(t['id'], type=mode, statut='en_cours', commande=t.get('commande'), debut=maintenant(),
                      message='Georama Production travaille… (' + noms.get(mode, mode).lower() + ')')
        self.signal()
        log.info('Georama Production (%s) : %s', mode, ' '.join(args[2:]))
        minutes = int(self.cfg.get('delai_3mf_minutes' if mode == '3mf' else 'delai_apercu_minutes', 360 if mode == '3mf' else 60))
        try:
            p = subprocess.run(args, capture_output=True, text=True, timeout=minutes * 60, encoding='utf-8', errors='replace',
                               cwd=os.path.dirname(script), env=dict(os.environ, PYTHONUTF8='1'),
                               creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            res = {}
            for ligne in (p.stdout or '').splitlines():
                if ligne.startswith('##RESULTAT '):
                    try:
                        res = json.loads(ligne[len('##RESULTAT '):])
                    except ValueError:
                        pass
            if p.returncode == 0 and res.get('statut') == 'fait':
                plus = ''
                if mode == 'pdf':
                    for nom_f in res.get('fichiers') or []:
                        plus += self.page_cadre_pdf(dossier, nom_f, c)
                self.resultat(t['id'], statut='fait', fin=maintenant(), fichiers=res.get('fichiers') or [], message=(res.get('message') or 'Fait.') + plus)
            else:
                fin = res.get('message') or ' / '.join((p.stderr or p.stdout or '').strip().splitlines()[-3:])[:400]
                log.error('Georama Production (%s) arrêté, code %s : %s', mode, p.returncode, (p.stderr or '')[-2000:])
                self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Georama Production s\u2019est arrêté. ' + fin)
        except subprocess.TimeoutExpired:
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Trop long : arrêté après %s minutes.' % minutes)
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Lancement impossible : %s' % e)
        finally:
            self.travail_en_cours = None

    def produire_3mf(self, t, c, dossier):
        modele = self.cfg.get('commande_3mf') or ''
        lien = t.get('lien') or c.get('lien') or ''
        if not modele:
            self.resultat(t['id'], type='3mf', statut='erreur', commande=t.get('commande'), debut=maintenant(), fin=maintenant(),
                          message='Georama Production n’est pas encore branché sur l’agent (réglage « commande_3mf »). En attendant : produis le .3mf comme d’habitude et dépose-le dans le dossier de la commande, le rendu se fera tout seul.')
            return
        if not lien:
            self.resultat(t['id'], type='3mf', statut='erreur', commande=t.get('commande'), debut=maintenant(), fin=maintenant(),
                          message='La commande n’a pas de lien de zone.')
            return
        avant = set(glob.glob(os.path.join(dossier, '*.3mf')))
        cmd = modele.format(lien=lien, sortie=dossier, numero=c.get('numero', ''), gamme=c.get('gamme', ''), segment=c.get('segment', ''))
        self.travail_en_cours = '.3mf de ' + (c.get('numero') or '')
        self.resultat(t['id'], type='3mf', statut='en_cours', commande=t.get('commande'), debut=maintenant(), message='Georama Production travaille…')
        self.signal()
        log.info('Production du .3mf : %s', cmd)
        try:
            p = subprocess.run(cmd if os.name == 'nt' else shlex.split(cmd), shell=(os.name == 'nt'), capture_output=True, text=True,
                               timeout=int(self.cfg.get('delai_3mf_minutes', 360)) * 60, encoding='utf-8', errors='replace')
            nouveaux = sorted(set(glob.glob(os.path.join(dossier, '*.3mf'))) - avant)
            if p.returncode == 0 and nouveaux:
                self.resultat(t['id'], statut='fait', fin=maintenant(), fichiers=[os.path.basename(x) for x in nouveaux],
                              message='%d fichier(s) .3mf produit(s). Le rendu suit.' % len(nouveaux))
            else:
                fin = (p.stderr or p.stdout or '').strip().splitlines()[-3:]
                self.resultat(t['id'], statut='erreur', fin=maintenant(),
                              message='Georama Production s’est arrêté (code %s). %s' % (p.returncode, ' / '.join(fin)[:400]))
        except subprocess.TimeoutExpired:
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Trop long : arrêté après %s minutes.' % self.cfg.get('delai_3mf_minutes', 360))
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Lancement impossible : %s' % e)
        finally:
            self.travail_en_cours = None

    def wix(self):
        if not (self.cfg.get('wix_cle_api') and self.cfg.get('wix_site_id')):
            return
        if time.time() - self.dernier_wix < 60 * float(self.cfg.get('wix_minutes', 10)):
            return
        self.dernier_wix = time.time()
        try:
            nouvelles = commandes_wix(self.cfg)
            ancien = lire_json(self.chemin('boite-wix.json'), {'items': []}) or {'items': []}
            connus = {x['id']: x for x in ancien.get('items', [])}
            for n in nouvelles:
                connus[n['id']] = n
            ecrire_json(self.chemin('boite-wix.json'), sorted(connus.values(), key=lambda x: x.get('date', ''))[-300:])
            log.info('Wix : %d article(s) de commande lus. %s', len(nouvelles), DIAG_WIX)
            # 1.7.5 : détail des cartes-cadeaux, seulement s'il y en a une dans les commandes
            if any(n.get('carteCadeau') for n in connus.values()):
                try:
                    cartes = cartes_cadeaux_wix(self.cfg)
                    vieux = lire_json(self.chemin('cartes-cadeaux.json'), {'items': []}) or {'items': []}
                    tout = {x['id']: x for x in vieux.get('items', [])}
                    tout.update({x['id']: x for x in cartes})
                    ecrire_json(self.chemin('cartes-cadeaux.json'), sorted(tout.values(), key=lambda x: x.get('date', ''))[-300:])
                except Exception as e:  # noqa: BLE001
                    log.warning('Wix, cartes-cadeaux : %s (la clé API a peut-être besoin de la permission « Cartes-cadeaux »)', e)
            if not DIAG_WIX.get('lues'):
                txt = 'Wix : la recherche de commandes ne renvoie rien. La clé API a sans doute besoin de la permission « Commandes » (Wix eCommerce : lire les commandes).'
                if not any(m.get('texte') == txt for m in self.messages):
                    self.messages.append({'quand': maintenant(), 'texte': txt})
        except Exception as e:  # noqa: BLE001
            self.messages.append({'quand': maintenant(), 'texte': 'Wix : %s' % e})
            log.warning('Wix : %s', e)

    def archiver_entonnoir(self, live):
        """Copie la collection Entonnoir du site dans OneDrive (Hub-Georama/entonnoir/AAAA-MM.json) ; rend tout l'historique."""
        dossier = self.chemin('entonnoir')
        os.makedirs(dossier, exist_ok=True)
        par_mois = {}
        for e in live:
            par_mois.setdefault((e.get('_createdDate') or 'inconnu')[:7], []).append(e)
        for mois, lst in par_mois.items():
            f = os.path.join(dossier, mois + '.json')
            ancien = {x.get('_id'): x for x in ((lire_json(f, {'items': []}) or {}).get('items') or [])}
            n = len(ancien)
            for e in lst:
                ancien[e.get('_id')] = e
            if len(ancien) != n or not os.path.exists(f):
                ecrire_json(f, sorted(ancien.values(), key=lambda x: x.get('_createdDate') or ''))
        tout = []
        for f in sorted(glob.glob(os.path.join(dossier, '*.json'))):
            tout += ((lire_json(f, {'items': []}) or {}).get('items') or [])
        return tout

    def vider_entonnoir(self, t):
        """Demandé dans le hub (bouton) : archive à jour, puis retire du site les entrées archivées de plus de N jours."""
        import stats
        jours = int((t.get('options') or {}).get('jours') or 7)
        self.resultat(t['id'], type='vider-entonnoir', statut='en_cours', debut=maintenant(), message='Archive du compteur…')
        try:
            live = stats.entrees_entonnoir(self.cfg)
            archive = {e.get('_id') for e in self.archiver_entonnoir(live)}
            limite = (dt.datetime.utcnow() - dt.timedelta(days=jours)).strftime('%Y-%m-%dT%H:%M:%S')
            ids = [e['_id'] for e in live if (e.get('_createdDate') or '') < limite and e.get('_id') in archive]
            faits = stats.supprimer_entonnoir(self.cfg, ids) if ids else 0
            self.resultat(t['id'], statut='fait', fin=maintenant(),
                          message='%d entrée(s) archivée(s) dans OneDrive puis retirée(s) du site ; il en reste %d.' % (faits, len(live) - faits))
            log.info('Entonnoir vidé : %d entrée(s) retirée(s) (plus de %d jours).', faits, jours)
            self.dernier_stats = 0
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Compteur non vidé : %s' % e)

    def suivi_wix(self, t, c):
        """Agent 1.6 : envoie le numéro de suivi à Wix (expédition de la commande) ; Wix avertit le client par courriel.
        Demande la permission « Gérer les commandes » de la clé API."""
        o = t.get('options') or {}
        suivi = (o.get('suivi') or c.get('suivi') or '').strip()
        wix_id = c.get('wixId') or o.get('wixId')
        transporteur = o.get('transporteur') or 'canadaPost'
        self.resultat(t['id'], type='suivi-wix', statut='en_cours', commande=t.get('commande'), debut=maintenant(), message='Envoi du suivi à Wix…')
        if not wix_id or not suivi:
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Il manque le numéro de suivi ou le lien avec la commande Wix.')
            return
        cle = ''.join(ch for ch in str(self.cfg['wix_cle_api']) if ch.isprintable()).strip()
        entetes = {'Authorization': cle, 'wix-site-id': str(self.cfg['wix_site_id']).strip(), 'Content-Type': 'application/json'}
        try:
            req = urllib.request.Request('https://www.wixapis.com/ecom/v1/orders/%s' % wix_id, headers=entetes)
            with urllib.request.urlopen(req, timeout=60) as r:
                commande = json.loads(r.read().decode('utf-8')).get('order') or {}
            lignes = [{'id': li['id']} for li in commande.get('lineItems', []) if li.get('id')]
            corps = json.dumps({'fulfillment': {'lineItems': lignes, 'trackingInfo': {'trackingNumber': suivi, 'shippingProvider': transporteur}}}).encode()
            req = urllib.request.Request('https://www.wixapis.com/ecom/v1/fulfillments/orders/%s/create-fulfillment' % wix_id, data=corps, method='POST', headers=entetes)
            with urllib.request.urlopen(req, timeout=60) as r:
                rep = json.loads(r.read().decode('utf-8'))
            lien = ''
            for f in (rep.get('orderWithFulfillments') or {}).get('fulfillments', []):
                if (f.get('trackingInfo') or {}).get('trackingNumber') == suivi:
                    lien = (f.get('trackingInfo') or {}).get('trackingLink') or ''
            self.resultat(t['id'], statut='fait', fin=maintenant(), lienSuivi=lien,
                          message='Suivi %s envoyé à Wix (commande n° %s) : le client reçoit le courriel d\u2019expédition de Wix.' % (suivi, c.get('wixNumero') or '?'))
            log.info('Suivi %s envoyé à Wix pour %s.', suivi, c.get('numero'))
        except urllib.error.HTTPError as e:
            detail = e.read().decode('utf-8', 'replace')[:300]
            if e.code == 409:
                self.resultat(t['id'], statut='fait', fin=maintenant(), message='Ce suivi était déjà dans Wix pour cette commande.')
            elif e.code == 403:
                self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Wix refuse (403) : ajouter la permission « Gérer les commandes » à la clé API du hub, puis redemander.')
            else:
                self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Wix répond %s : %s' % (e.code, detail or e.reason))
        except Exception as e:  # noqa: BLE001
            self.resultat(t['id'], statut='erreur', fin=maintenant(), message='Suivi non envoyé : %s' % e)

    def synchro_production(self, cmds):
        """Ce qui est produit directement dans Georama Production (même numéro de commande) arrive dans la fiche du hub."""
        if time.time() - getattr(self, 'dernier_synchro', 0) < 60:
            return
        self.dernier_synchro = time.time()
        racine = os.path.join(self.cfg.get('dossier_production') or '', 'commandes')
        if not os.path.isdir(racine):
            return
        noms = {'apercu_plan.png': 'apercu-rapide.png', 'coupe.png': 'coupe.png', 'plan_plaques.png': 'plan-plaques.png'}
        for c in cmds:
            num = (c.get('numero') or '').strip()
            if not num:
                continue
            src = os.path.join(racine, 'georama_' + re.sub(r'[^\w\-]', '_', num))
            if not os.path.isdir(src):
                continue
            dest = self.chemin('commandes', nom_dossier(num))
            self.lire_besoins(num, src)
            try:
                os.makedirs(dest, exist_ok=True)
                deja = [os.path.getmtime(f) for f in glob.glob(os.path.join(dest, '*.3mf'))]
                for f in glob.glob(os.path.join(src, '*.3mf')):
                    if f.lower().endswith('.gcode.3mf'):
                        continue
                    t = os.path.getmtime(f)
                    if not any(d >= t - 1 for d in deja):          # pas déjà copié par le pont (même date)
                        shutil.copy2(f, os.path.join(dest, os.path.basename(f)))
                        log.info('Synchro Production : %s -> %s', os.path.basename(f), dest)
                # 1.11.1 : les fichiers tranchés (.gcode.3mf, ~200 Mo) restent dans Georama Production (copie sur clé USB
                # depuis Production) : ils sont seulement signalés au hub (tranches()), pas copiés dans OneDrive.
                for f in glob.glob(os.path.join(src, '*')):
                    b = os.path.basename(f)
                    cible = noms.get(b) or (b if b.lower().endswith('.pdf') and b.split('_')[0] in ('Maquette', 'Confirmation', 'Previsualisation', 'Soumission') else None)
                    if not cible:
                        continue
                    # copie de conflit OneDrive (« …-DESKTOP-XXXX.pdf ») à côté de l'original : ignorée
                    if b.lower().endswith('.pdf') and re.search(r'-[A-Z][A-Z0-9-]*\.pdf$', b) and \
                            os.path.exists(os.path.join(src, re.sub(r'-[A-Z][A-Z0-9-]*\.pdf$', '.pdf', b))):
                        continue
                    # 1.7.4 : le PDF client s'appelle « Maquette_Georama_<numéro>.pdf » dans le hub (un seul PDF, pas « Confirmation »)
                    cible = re.sub(r'^Confirmation_Georama_', 'Maquette_Georama_', cible)
                    d = os.path.join(dest, cible)
                    if not os.path.exists(d) or os.path.getmtime(f) > os.path.getmtime(d) + 1:
                        shutil.copy2(f, d)
                    if cible.startswith('Maquette_Georama_'):
                        # anciens noms du même PDF : Confirmation_Georama_<num>.pdf et ses copies de conflit OneDrive
                        # (Confirmation_Georama_<num>-DESKTOP-XXXX.pdf), Maquette_Georama_<num>-XXXX.pdf
                        tige = re.escape(cible[len('Maquette_Georama_'):-4])
                        motif = re.compile(r'^(Confirmation_Georama_' + tige + r'|Maquette_Georama_' + tige + r'-[A-Z0-9-]*[A-Z][A-Z0-9-]*)(-[A-Z0-9-]*[A-Z][A-Z0-9-]*)?\.pdf$')
                        for vieux in os.listdir(dest):
                            if vieux != cible and motif.match(vieux):
                                try:
                                    os.remove(os.path.join(dest, vieux))
                                    log.info('Ancien PDF retiré : %s', vieux)
                                except OSError as e:
                                    log.warning('Ancien PDF %s : %s', vieux, e)
            except OSError as e:
                log.warning('Synchro Production (%s) : %s', num, e)

    def lire_besoins(self, num, src):
        """1.7 : couleurs de filament du dernier .3mf de Georama Production (rapport.json) pour le hub,
        qui les compare au contenu de l'AMS avant de lancer une plaque."""
        f = os.path.join(src, 'rapport.json')
        try:
            if not os.path.isfile(f):
                return
            t = os.path.getmtime(f)
            deja = self.besoins.get(num)
            if deja and deja.get('t') == t:
                return
            with open(f, encoding='utf-8') as fh:
                r = json.load(fh)
            fil = r.get('filaments') or {}
            cols = sorted({str(v).upper() for v in fil.values() if v})
            noms = {}
            for piece, info in (r.get('pieces') or {}).items():
                col = str((info or {}).get('couleur') or '').upper()
                if col:
                    noms.setdefault(col, []).append(piece)
            self.besoins[num] = {'t': t, 'couleurs': cols, 'pieces': {k: v[:4] for k, v in noms.items()},
                                 'fait': dt.datetime.fromtimestamp(t).isoformat(timespec='seconds')}
        except (OSError, ValueError) as e:
            log.warning('Couleurs de %s illisibles : %s', num, e)

    def codes_ami(self, cmds):
        """1.17 : crée dans Wix le code ami de chaque nouveau client (10 % sur une maquette, une fois par personne).
        codes-ami.json garde les codes déjà traités : un code supprimé ou désactivé à la main dans Wix n'est pas recréé."""
        if self.cfg.get('codes_ami_auto') is False or not (self.cfg.get('wix_cle_api') and self.cfg.get('wix_site_id')):
            return
        if time.time() < getattr(self, 'codes_ami_pause', 0):
            return
        chemin = self.chemin('codes-ami.json')
        lu = lire_json(chemin) if os.path.exists(chemin) else {'items': []}
        if not isinstance(lu, dict):      # fichier illisible (OneDrive) : ne rien recréer à l'aveugle
            return
        faits = {x['id']: x for x in lu.get('items', []) if x.get('id')}
        voulus = {}
        for c in cmds:
            if merite_code_ami(c):
                voulus.setdefault(code_ami(c), c['numero'])
        manquants = [k for k in voulus if k not in faits]
        if not manquants:
            return
        import stats
        crees = 0
        try:
            existants = {str(k.get('code') or '').upper() for k in stats.coupons(self.cfg)}
            for k in manquants:
                if k not in existants:
                    stats.creer_coupon_ami(self.cfg, k, PRODUIT_MAQUETTE, RABAIS_AMI)
                    crees += 1
                    log.info('Code ami créé dans Wix : %s (%s)', k, voulus[k])
                faits[k] = {'id': k, 'numero': voulus[k], 'creeParAgent': k not in existants, 'le': maintenant()}
                ecrire_json(chemin, list(faits.values()))
        except Exception as e:  # noqa: BLE001
            self.codes_ami_pause = time.time() + 3600
            log.warning('Codes ami : %s', e)
            txt = 'Code ami pas créé dans Wix, nouvel essai dans 1 h : %s' % str(e)[:160]
            if not any(m.get('texte') == txt for m in self.messages):
                self.messages.append({'quand': maintenant(), 'texte': txt})
        if crees:   # relire les coupons dans 2 min (Wix met un moment à les lister) : la fiche verra le code actif
            self.dernier_stats = time.time() - 60 * float(self.cfg.get('stats_minutes', 60)) + 120

    def stats(self):
        """Achalandage Wix, paniers abandonnés, zones des visiteurs et pubs Meta, une fois l'heure (stats-wix.json, stats-meta.json)."""
        if time.time() - getattr(self, 'dernier_stats', 0) < 60 * float(self.cfg.get('stats_minutes', 60)):
            return
        self.dernier_stats = time.time()
        import stats
        if self.cfg.get('wix_cle_api') and self.cfg.get('wix_site_id'):
            entrees = None
            try:
                entrees = self.archiver_entonnoir(stats.entrees_entonnoir(self.cfg))
            except Exception as e:  # noqa: BLE001
                log.warning('Archive Entonnoir : %s', e)
            try:
                d = stats.stats_wix(self.cfg, entrees)
                ecrire_json(self.chemin('stats-wix.json'), [dict(d, id='wix', lu=maintenant())])
                log.info('Stats Wix : %d zone(s), erreurs : %s', len(d.get('zones') or []), d.get('erreurs') or 'aucune')
            except Exception as e:  # noqa: BLE001
                log.warning('Stats Wix : %s', e)
        if self.cfg.get('meta_jeton') and self.cfg.get('meta_compte'):
            try:
                d = stats.stats_meta(self.cfg)
                ecrire_json(self.chemin('stats-meta.json'), [dict(d, id='meta', lu=maintenant())])
                log.info('Stats Meta : %d ligne(s), erreurs : %s', len(d.get('jours') or []), d.get('erreurs') or 'aucune')
            except Exception as e:  # noqa: BLE001
                log.warning('Stats Meta : %s', e)

    def tour(self):
        self.signal()
        cmds = self.commandes()
        self.dossiers_commandes(cmds)
        self.charger_resultats()
        self.travaux(cmds)
        self.synchro_production(cmds)
        self.rendus_automatiques()
        self.wix()
        self.codes_ami(cmds)
        self.stats()
        self.signal()
        self.mise_a_jour()

    # ---------- 1.12 : mise à jour toute seule ----------
    URL_VERSION = 'https://outil.georama.ca/hub/agent/version.json'
    FICHIERS_AGENT = ('agent_georama.py', 'rendu3mf.py', 'stats.py', 'configurer.py', 'brancher_meta.py', 'Configurer.bat',
                      'Demarrer agent.bat', 'Arreter agent.bat', 'Voir le journal.bat', 'LISEZMOI.txt', 'config.exemple.json',
                      'Brancher Meta.bat')
    # 1.13 : l'agent ne copie plus rien dans Georama Production (produire_hub.py y est géré par Production elle-même)
    FICHIERS_PRODUCTION = ()

    def mise_a_jour(self):
        """Toutes les 30 min, quand l'agent ne travaille pas : si une version plus récente est publiée sur
        outil.georama.ca (hub/agent/version.json), la télécharge, vérifie le zip (SHA-256, code Python valide), remplace
        ses fichiers (config.json gardé), met à jour le pont dans Georama Production, ajoute les modules Python
        manquants, puis redémarre. Réglage config.json : « mise_a_jour_auto »: false pour l'arrêter."""
        if self.cfg.get('mise_a_jour_auto') is False or self.travail_en_cours:
            return
        if time.time() - getattr(self, 'dernier_maj', 0) < int(self.cfg.get('mise_a_jour_minutes', 30)) * 60:
            return
        self.dernier_maj = time.time()
        try:
            en_attente = lire_json(self.chemin('travaux.json'), {'items': []}) or {'items': []}
            if any(self.a_faire(t) for t in en_attente.get('items', [])):
                return   # un travail attend : on met à jour plus tard
            with urllib.request.urlopen(self.URL_VERSION + '?t=%d' % time.time(), timeout=20) as r:
                info = json.loads(r.read().decode('utf-8'))
            nouvelle = str(info.get('version') or '')
            vers = lambda v: tuple(int(x) for x in re.findall(r'\d+', v)[:3])
            if not nouvelle or vers(nouvelle) <= vers(VERSION):
                return
            url_zip = self.URL_VERSION.rsplit('/', 1)[0] + '/' + (info.get('zip') or 'agent-georama.zip') + '?v=' + nouvelle
            with urllib.request.urlopen(url_zip, timeout=120) as r:
                donnees = r.read()
            if info.get('sha256') and hashlib.sha256(donnees).hexdigest() != info['sha256']:
                raise RuntimeError('le zip téléchargé ne correspond pas (SHA-256)')
            ici = os.path.dirname(os.path.abspath(__file__))
            with tempfile.TemporaryDirectory() as tmp:
                chemin_zip = os.path.join(tmp, 'agent.zip')
                with open(chemin_zip, 'wb') as f:
                    f.write(donnees)
                with zipfile.ZipFile(chemin_zip) as z:
                    z.extractall(os.path.join(tmp, 'x'))
                src = next((os.path.join(dp) for dp, _dn, fn in os.walk(os.path.join(tmp, 'x')) if 'agent_georama.py' in fn), None)
                if not src:
                    raise RuntimeError('agent_georama.py absent du zip')
                with open(os.path.join(src, 'agent_georama.py'), encoding='utf-8') as f:
                    if "VERSION = '%s'" % nouvelle not in f.read():
                        raise RuntimeError('version du zip différente de version.json')
                for n in ('agent_georama.py', 'rendu3mf.py', 'stats.py', 'produire_hub.py'):
                    if os.path.exists(os.path.join(src, n)):
                        py_compile.compile(os.path.join(src, n), doraise=True, cfile=os.path.join(tmp, n + 'c'))
                sauvegarde = os.path.join(ici, 'version-precedente')
                os.makedirs(sauvegarde, exist_ok=True)
                for n in self.FICHIERS_AGENT:
                    if os.path.exists(os.path.join(src, n)):
                        if os.path.exists(os.path.join(ici, n)):
                            shutil.copy2(os.path.join(ici, n), os.path.join(sauvegarde, n))
                        shutil.copy2(os.path.join(src, n), os.path.join(ici, n))
                prod = self.cfg.get('dossier_production') or ''
                if prod and os.path.isdir(os.path.join(prod, 'georama_prod')):
                    for n in self.FICHIERS_PRODUCTION:
                        if os.path.exists(os.path.join(src, n)):
                            shutil.copy2(os.path.join(src, n), os.path.join(prod, n))
            # Modules Python demandés par la nouvelle version
            modules = [m for m in info.get('modules') or [] if re.match(r'^[A-Za-z0-9_.-]+$', m)]
            if modules:
                py = os.path.join(os.path.dirname(sys.executable), 'python.exe' if os.name == 'nt' else 'python')
                if not os.path.exists(py):
                    py = sys.executable
                subprocess.run([py, '-m', 'pip', 'install', *modules, '--quiet', '--only-binary=:all:', '--disable-pip-version-check'],
                               timeout=900, capture_output=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            log.info('Mise à jour : %s -> %s. Redémarrage.', VERSION, nouvelle)
            self.messages.append({'quand': maintenant(), 'texte': 'Mise à jour toute seule : %s → %s' % (VERSION, nouvelle)})
            self.signal()
            drapeaux = getattr(subprocess, 'DETACHED_PROCESS', 0) | getattr(subprocess, 'CREATE_NEW_PROCESS_GROUP', 0)
            subprocess.Popen([sys.executable, os.path.join(ici, 'agent_georama.py')], cwd=ici, creationflags=drapeaux, close_fds=True)
            time.sleep(2)
            os._exit(0)
        except Exception as e:  # noqa: BLE001
            log.warning('Mise à jour toute seule impossible : %s', e)
            self.messages.append({'quand': maintenant(), 'texte': 'Mise à jour impossible : %s' % str(e)[:200]})

    def ordi_officiel(self):
        """v1.7.1 : nom de l'ordi de la maison choisi dans le hub (reglages.json › ordiMaison).
        Deux agents qui écrivent agent.json en même temps créent des centaines de copies de conflit
        OneDrive et se disputent les travaux : un agent sur un autre ordi reste donc en veille."""
        r = lire_json(os.path.join(self.hub, 'reglages.json'), {}) or {}
        items = r.get('items') if isinstance(r, dict) else None
        return str(((items or [{}])[0] or {}).get('ordiMaison') or '').strip()

    def boucle(self):
        log.info('Agent Georama %s démarré. Dossier du hub : %s', VERSION, self.hub)
        en_veille = False
        while True:
            debut = time.time()
            try:
                officiel = self.ordi_officiel() if os.path.isdir(self.hub) else ''
                if not os.path.isdir(self.hub):
                    log.warning('Dossier du hub introuvable : %s (OneDrive synchronisé ? hub déjà créé ?)', self.hub)
                elif officiel and officiel.lower() != socket.gethostname().lower():
                    if not en_veille:
                        log.warning("L'ordi de la maison est %s, pas %s : l'agent reste en veille (aucun fichier écrit). "
                                    "Pour l'arrêter pour de bon : Arreter agent.bat, puis retirer son raccourci du dossier Démarrage.",
                                    officiel, socket.gethostname())
                        en_veille = True
                    time.sleep(60)
                    continue
                else:
                    en_veille = False
                    self.tour()
            except Exception:  # noqa: BLE001
                log.error('Erreur dans le tour : %s', traceback.format_exc())
            time.sleep(max(2, float(self.cfg.get('intervalle_secondes', 20)) - (time.time() - debut)))


def main():
    configurer_journal()
    cfg = lire_config()
    if '--une-fois' in sys.argv:
        Agent(cfg).tour()
        return
    if '--test-rendu' in sys.argv:
        from rendu3mf import rendre_fichier
        print(rendre_fichier(sys.argv[sys.argv.index('--test-rendu') + 1]))
        return
    Agent(cfg).boucle()


if __name__ == '__main__':
    main()

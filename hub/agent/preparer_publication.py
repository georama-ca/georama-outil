"""Prépare la publication de l'agent : régénère agent-georama.zip (mêmes fichiers, même ordre, dossier Agent-Georama/)
et écrit version.json (version, SHA-256 du zip, modules Python). L'agent installé lit version.json sur
outil.georama.ca toutes les 30 minutes et se met à jour tout seul (agent 1.12 et plus).

Utilisation, depuis la racine du dépôt :  python hub/agent/preparer_publication.py
Pas inclus dans le zip.
"""
import hashlib
import json
import os
import re
import zipfile

ICI = os.path.dirname(os.path.abspath(__file__))
ZIP = os.path.join(ICI, 'agent-georama.zip')
MODULES = ['numpy', 'paho-mqtt', 'pypdf', 'pillow']
# 1.13 : fichiers de Georama Production retirés du zip (Production gère son propre produire_hub.py)
EXCLUS = {'produire_hub.py', 'Lancer depuis le hub.vbs', 'Installer le bouton du hub.cmd'}


def main():
    with open(os.path.join(ICI, 'agent_georama.py'), encoding='utf-8') as f:
        version = re.search(r"^VERSION = '([^']+)'", f.read(), re.M).group(1)
    ancien = zipfile.ZipFile(ZIP)
    infos = ancien.infolist()
    tmp = ZIP + '.new'
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as out:
        for i in infos:
            if i.is_dir():
                out.writestr(i, b'')
                continue
            nom = i.filename.split('/', 1)[1]
            if nom in EXCLUS:
                continue
            ni = zipfile.ZipInfo(i.filename, date_time=i.date_time)
            ni.compress_type = zipfile.ZIP_DEFLATED
            ni.external_attr = i.external_attr
            with open(os.path.join(ICI, nom), 'rb') as f:
                out.writestr(ni, f.read())
    ancien.close()
    os.replace(tmp, ZIP)
    with open(ZIP, 'rb') as f:
        sha = hashlib.sha256(f.read()).hexdigest()
    with open(os.path.join(ICI, 'version.json'), 'w', encoding='utf-8') as f:
        json.dump({'version': version, 'zip': 'agent-georama.zip', 'sha256': sha, 'modules': MODULES}, f, indent=2)
        f.write('\n')
    print('Agent', version, '· zip', sha[:12], '· version.json écrit')


if __name__ == '__main__':
    main()

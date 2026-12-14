"""Freeze coordinate-derived geometry. No invented ligand connectivity."""
import json
from pathlib import Path
ROOT = Path(__file__).parent
SCI = ROOT / 'assets/science'

def sdf(name):
    lines = (SCI / (name + '_ideal.sdf')).read_text().splitlines()
    n, b = int(lines[3][:3]), int(lines[3][3:6])
    atoms = []
    for l in lines[4:4+n]:
        atoms.append({'p':[float(l[:10]),float(l[10:20]),float(l[20:30])], 'e':l[31:34].strip()})
    bonds = [[int(l[:3])-1,int(l[3:6])-1,int(l[6:9])] for l in lines[4+n:4+n+b]]
    return {'atoms':atoms,'bonds':bonds,'source':'https://files.rcsb.org/ligands/download/'+name+'_ideal.sdf'}

protein, ligand, backbone = [], [], []
for l in (SCI / '3RFM.pdb').read_text().splitlines():
    if l.startswith(('ATOM  ','HETATM')) and l[16] in (' ','A'):
        a={'p':[float(l[30:38]),float(l[38:46]),float(l[46:54])], 'e':l[76:78].strip(), 'name':l[12:16].strip(), 'res':l[17:20].strip(),'seq':int(l[22:26])}
        if l.startswith('ATOM'):
            protein.append(a)
            if a['name']=='CA':backbone.append(a)
        elif a['res']=='CFF':ligand.append(a)

# Match measured ligand atom names to explicit CCD bond names/orders.
# Unresolved ligand hydrogens are not invented in the bound-pose view.
bound_bonds=[]
lookup={a['name']:i for i,a in enumerate(ligand)}
in_bonds=False
for l in (SCI/'CFF.cif').read_text().splitlines():
    if l.startswith('_chem_comp_bond.'):in_bonds=True;continue
    if in_bonds and l.startswith('#'):break
    if in_bonds and l.startswith('CFF '):
        row=l.split()
        if row[1] in lookup and row[2] in lookup:
            bound_bonds.append([lookup[row[1]],lookup[row[2]],{'SING':1,'DOUB':2,'TRIP':3}[row[3]]])
center=[sum(a['p'][k] for a in protein)/len(protein) for k in range(3)]
data={'caffeine':sdf('CFF'),'adenosine':sdf('ADN'),'protein':protein,'backbone':backbone,'bound':{'atoms':ligand,'bonds':bound_bonds},'center':center}
(SCI / 'geometry.json').write_text(json.dumps(data,separators=(',',':')))
assert len(protein)>2000 and len(ligand)==14
assert len(data['caffeine']['atoms'])==24 and len(data['adenosine']['atoms'])==32
print('Coordinate-derived geometry:',len(protein),'protein atoms;',len(ligand),'bound caffeine heavy atoms;',len(backbone),'backbone positions')

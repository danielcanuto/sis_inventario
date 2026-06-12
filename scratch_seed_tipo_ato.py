import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from inventory.models import MetadataFieldDef, DocumentSpecies

# 1. Criar o campo dinâmico "Tipo de Ato"
field, created = MetadataFieldDef.objects.get_or_create(
    name="tipo_ato",
    defaults={
        "label": "Tipo de Ato",
        "field_type": "text"
    }
)

# 2. Buscar ou criar a espécie "Portaria"
species, created = DocumentSpecies.objects.get_or_create(name="Portaria")

# 3. Vincular o campo à espécie
species.fields.add(field)

print(f"Sucesso: Campo 'Tipo de Ato' vinculado à espécie 'Portaria'.")

from django.core.management.base import BaseCommand
from inventory.models import MetadataFieldDef, DocumentSpecies

class Command(BaseCommand):
    help = 'Cria o campo dinâmico Tipo de Ato para a espécie Portaria'

    def handle(self, *args, **options):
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

        self.stdout.write(self.style.SUCCESS("Sucesso: Campo 'Tipo de Ato' vinculado à espécie 'Portaria'."))

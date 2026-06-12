import csv
import json
from datetime import datetime
from django.core.management.base import BaseCommand
from inventory.models import Document, Location, Box, DocumentSpecies, ConservationState

class Command(BaseCommand):
    help = 'Importa documentos de um arquivo CSV de forma flexível e parametrizável.'

    def add_arguments(self, parser):
        parser.add_argument('csv_file', type=str, help='O caminho absoluto ou relativo para o arquivo CSV')
        parser.add_argument('--species', type=str, required=True, help='O nome da Espécie Documental (Ex: "Portaria", "Fotografia")')
        parser.add_argument('--delimiter', type=str, default=';', help='Delimitador do CSV (Padrão: ;)')

    def handle(self, *args, **kwargs):
        csv_file_path = kwargs['csv_file']
        species_name = kwargs['species']
        delimiter = kwargs['delimiter']

        # 1. Garante a existência da Espécie Documental
        species, _ = DocumentSpecies.objects.get_or_create(name=species_name)
        self.stdout.write(self.style.SUCCESS(f'Iniciando importação para a Espécie: {species.name}'))

        # ==========================================
        # MAPEAMENTO DE COLUNAS BASE (Configurável)
        # ==========================================
        # As chaves são os campos reais do Model Document.
        # Os valores são os cabeçalhos exatos na sua planilha CSV.
        MAPPING_CORE_FIELDS = {
            'identifier': 'Número da Portaria',
            'title_or_subject': 'Ementa / Assunto',
            'date_produced': 'Data de Emissão',
            'is_digitized': 'Digitalizado?',
            'digital_file_code': 'Código do Arquivo Digital',
            'notes': 'Observações',
            'conservation_state': 'Estado de Conservação',
            'location_name': 'Localização no Acervo',
            'box_code': 'Caixa / Volume Físico'
        }

        success_count = 0

        try:
            with open(csv_file_path, mode='r', encoding='utf-8-sig') as file:
                reader = csv.DictReader(file, delimiter=delimiter)
                
                for row_num, row in enumerate(reader, start=1):
                    try:
                        # Pula linhas vazias onde não há identificador (Evita sujeira do excel)
                        id_header = MAPPING_CORE_FIELDS.get('identifier')
                        if not row.get(id_header) or str(row.get(id_header)).strip() == "":
                            continue

                        # --- PROCESSAMENTO DE CHAVES ESTRANGEIRAS (Taxonomias) ---
                        conservation_obj = None
                        if row.get(MAPPING_CORE_FIELDS['conservation_state']):
                            conservation_obj, _ = ConservationState.objects.get_or_create(
                                name=row[MAPPING_CORE_FIELDS['conservation_state']].strip()
                            )
                        
                        location_obj = None
                        if row.get(MAPPING_CORE_FIELDS['location_name']):
                            location_obj, _ = Location.objects.get_or_create(
                                name=row[MAPPING_CORE_FIELDS['location_name']].strip()
                            )

                        box_obj = None
                        if row.get(MAPPING_CORE_FIELDS['box_code']):
                            box_obj, _ = Box.objects.get_or_create(
                                code=row[MAPPING_CORE_FIELDS['box_code']].strip(),
                                defaults={'location': location_obj}
                            )

                        # --- CONVERSÃO DE TIPOS DE DADOS ---
                        
                        # Data (DD/MM/AAAA para YYYY-MM-DD)
                        raw_date = row.get(MAPPING_CORE_FIELDS['date_produced'])
                        formatted_date = None
                        if raw_date and raw_date.strip():
                            try:
                                formatted_date = datetime.strptime(raw_date.strip(), '%d/%m/%Y').date()
                            except ValueError:
                                self.stdout.write(self.style.WARNING(f"Aviso na linha {row_num}: Data '{raw_date}' inválida. Salvando como vazio."))

                        # Booleano (Sim/Não para True/False)
                        raw_digitized = str(row.get(MAPPING_CORE_FIELDS['is_digitized'], '')).strip().lower()
                        is_digitized_bool = True if raw_digitized in ['sim', 's', 'yes', 'y'] else False

                        # --- A MAGIA DA VERSATILIDADE (JSONField) ---
                        # Qualquer coluna do CSV que NÃO esteja no dicionário MAPPING_CORE_FIELDS, 
                        # vai ser dinamicamente jogada para dentro do nosso JSON.
                        specific_metadata = {}
                        core_headers = list(MAPPING_CORE_FIELDS.values())
                        
                        for col_name, col_value in row.items():
                            if col_name not in core_headers and col_name is not None:
                                # Limpa valores vazios para não inflar o JSON
                                clean_val = col_value.strip() if col_value else ""
                                if clean_val:
                                    specific_metadata[col_name] = clean_val

                        # --- CRIAÇÃO DO REGISTRO ---
                        Document.objects.update_or_create(
                            identifier=row[MAPPING_CORE_FIELDS['identifier']].strip(),
                            species=species,
                            defaults={
                                'title_or_subject': row.get(MAPPING_CORE_FIELDS['title_or_subject'], '').strip(),
                                'date_produced': formatted_date,
                                'is_digitized': is_digitized_bool,
                                'digital_file_code': row.get(MAPPING_CORE_FIELDS['digital_file_code'], '').strip(),
                                'notes': row.get(MAPPING_CORE_FIELDS['notes'], '').strip(),
                                'conservation_state': conservation_obj,
                                'box': box_obj,
                                'specific_metadata': specific_metadata
                            }
                        )
                        success_count += 1

                    except Exception as e:
                        self.stdout.write(self.style.ERROR(f"Erro ao processar linha {row_num}: {str(e)}"))

            self.stdout.write(self.style.SUCCESS(f'Importação concluída! {success_count} documentos processados.'))

        except FileNotFoundError:
            self.stdout.write(self.style.ERROR(f"Arquivo CSV não encontrado: {csv_file_path}"))
        except Exception as e:
             self.stdout.write(self.style.ERROR(f"Erro genérico: {str(e)}"))

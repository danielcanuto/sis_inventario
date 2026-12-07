from django.db import models
from simple_history.models import HistoricalRecords
from django.core.exceptions import ValidationError

class Location(models.Model):
    name = models.CharField(max_length=100, verbose_name="Nome da Localização", help_text="Ex: Estante A, Sala 01")
    description = models.TextField(blank=True, null=True, verbose_name="Descrição")

    def __str__(self):
        return self.name

class Box(models.Model):
    code = models.CharField(max_length=50, verbose_name="Código da Caixa/Volume")
    location = models.ForeignKey(Location, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Localização Físico")
    
    def __str__(self):
        return f"{self.code} - {self.location.name if self.location else 'Sem Local'}"

# --- CATÁLOGO DE METADADOS (O POOL RELACIONAL) ---
class MetadataFieldDef(models.Model):
    FIELD_TYPES = [
        ('text', 'Texto Curto'),
        ('textarea', 'Texto Longo'),
        ('date', 'Data'),
        ('number', 'Número'),
        ('select', 'Lista de Seleção'),
    ]
    name = models.CharField(max_length=50, unique=True, verbose_name="Nome Interno", help_text="Apenas letras minúsculas sem espaços (ex: tipo_ato)")
    label = models.CharField(max_length=100, verbose_name="Nome na Tela", help_text="O que o operador vai ler (ex: Tipo de Ato)")
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES, default='text', verbose_name="Tipo de Dado")
    choices = models.TextField(blank=True, null=True, verbose_name="Opções da Lista", help_text="Opções separadas por vírgula (ex: Nomeação, Exoneração). Usado apenas se o tipo for Lista de Seleção.")

    class Meta:
        verbose_name = "Campo Optativo"
        verbose_name_plural = "Catálogo de Campos"

    def __str__(self):
        return f"{self.label} ({self.name})"

class DocumentSpecies(models.Model):
    name = models.CharField(max_length=100, verbose_name="Nome da Espécie", help_text="Ex: Portaria, Fotografia, Mapa")
    description = models.TextField(blank=True, null=True, verbose_name="Descrição/Definição")
    
    # Relação Transparente com os campos optativos
    fields = models.ManyToManyField(MetadataFieldDef, blank=True, verbose_name="Campos Habilitados")
    
    history = HistoricalRecords() # Trilha de Auditoria

    class Meta:
        verbose_name = "Espécie Documental"
        verbose_name_plural = "Espécies Documentais"

    def __str__(self):
        return self.name

# --- CONTROLE DE AUTORIDADES (Baseado na ISAAR-CPF) ---
class ActorProfile(models.Model):
    name = models.CharField(max_length=100, unique=True, verbose_name="Perfil/Papel", help_text="Ex: Servidor, Discente, Unidade Interna, Órgão Externo")

    class Meta:
        verbose_name = "Perfil de Ator"
        verbose_name_plural = "Perfis de Atores"

    def __str__(self):
        return self.name

class Authority(models.Model):
    ENTITY_TYPES = [
        ('PF', 'Pessoa Física'),
        ('PJ', 'Pessoa Jurídica / Órgão'),
    ]
    
    PRIMARY_ID_TYPES = [
        ('CPF', 'CPF'),
        ('CNPJ', 'CNPJ'),
        ('SIGLA', 'Sigla Institucional'),
        ('OUTRO', 'Outro'),
    ]
    
    name = models.CharField(max_length=255, verbose_name="Nome Completo / Razão Social")
    disambiguation_note = models.CharField(max_length=255, blank=True, null=True, verbose_name="Nota de Desambiguação", help_text="Informação para diferenciar homônimos (Ex: Professor do CCHLA vs Servidor da TI)")
    entity_type = models.CharField(max_length=2, choices=ENTITY_TYPES, default='PF', verbose_name="Tipo de Entidade")
    
    primary_identifier_type = models.CharField(max_length=10, choices=PRIMARY_ID_TYPES, blank=True, null=True, verbose_name="Tipo do Documento Base")
    primary_identifier = models.CharField(max_length=100, blank=True, null=True, verbose_name="Número do Documento Base", help_text="Ex: Número do CPF ou CNPJ.")
    
    history = HistoricalRecords() # Trilha de Auditoria

    def clean(self):
        # Validação Básica de Dados
        if self.primary_identifier_type == 'CPF' and self.primary_identifier:
            numeros = ''.join(filter(str.isdigit, self.primary_identifier))
            if len(numeros) != 11:
                raise ValidationError({'primary_identifier': 'Um CPF válido deve conter exatamente 11 dígitos numéricos.'})
        
        if self.primary_identifier_type == 'CNPJ' and self.primary_identifier:
            numeros = ''.join(filter(str.isdigit, self.primary_identifier))
            if len(numeros) != 14:
                raise ValidationError({'primary_identifier': 'Um CNPJ válido deve conter exatamente 14 dígitos numéricos.'})

    class Meta:
        verbose_name = "Autoridade (Pessoa/Órgão)"
        verbose_name_plural = "Autoridades (Pessoas/Órgãos)"
        ordering = ['name']

    def __str__(self):
        id_str = f" - {self.primary_identifier_type}: {self.primary_identifier}" if self.primary_identifier else ""
        note_str = f" ({self.disambiguation_note})" if self.disambiguation_note else ""
        return f"{self.name}{note_str}{id_str}"

class AuthorityRole(models.Model):
    SPECIFIC_ID_TYPES = [
        ('SIAPE', 'Matrícula SIAPE'),
        ('MATRICULA', 'Matrícula Acadêmica'),
        ('OAB', 'OAB'),
        ('OUTRO', 'Outro'),
    ]
    
    authority = models.ForeignKey(Authority, on_delete=models.CASCADE, related_name="roles", verbose_name="Autoridade")
    profile = models.ForeignKey(ActorProfile, on_delete=models.PROTECT, verbose_name="Perfil Assumido")
    specific_identifier_type = models.CharField(max_length=20, choices=SPECIFIC_ID_TYPES, default='OUTRO', verbose_name="Tipo de Identificador")
    specific_identifier = models.CharField(max_length=100, blank=True, null=True, verbose_name="Número do Identificador do Perfil", help_text="Ex: O número do SIAPE")

    class Meta:
        verbose_name = "Vínculo de Perfil"
        verbose_name_plural = "Vínculos de Perfis"
        unique_together = ('authority', 'profile', 'specific_identifier')

    def __str__(self):
        return f"{self.profile.name} - {self.specific_identifier_type}: {self.specific_identifier}"

class ConservationState(models.Model):
    name = models.CharField(max_length=50, verbose_name="Estado", help_text="Ex: Bom, Regular, Péssimo, Restaurado")

    def __str__(self):
        return self.name

class ProducingUnit(models.Model):
    name = models.CharField(max_length=255, unique=True, verbose_name="Nome da Unidade Produtora", help_text="Ex: Departamento de Recursos Humanos")
    sigla = models.CharField(max_length=20, unique=True, blank=True, null=True, verbose_name="Sigla", help_text="Ex: DRH")
    description = models.TextField(blank=True, null=True, verbose_name="Descrição")

    class Meta:
        verbose_name = "Unidade Produtora"
        verbose_name_plural = "Unidades Produtoras"
        ordering = ['name']

    def __str__(self):
        return self.name

class Document(models.Model):
    # Taxonomias Base
    species = models.ForeignKey(DocumentSpecies, on_delete=models.PROTECT, verbose_name="Espécie Documental")
    producing_unit = models.ForeignKey(
        ProducingUnit, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='documents', 
        verbose_name="Unidade Produtora"
    )
    
    # Informações Comuns a todo documento (Indexadas via db_index=True para alta performance)
    identifier = models.CharField(max_length=100, db_index=True, verbose_name="Identificador/Número", help_text="Ex: 010/2026")
    date_produced = models.DateField(db_index=True, blank=True, null=True, verbose_name="Data de Emissão/Produção")
    title_or_subject = models.TextField(verbose_name="Ementa / Assunto / Título")
    
    # Conservação e Guarda
    conservation_state = models.ForeignKey(ConservationState, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Estado de Conservação")
    box = models.ForeignKey(Box, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Caixa / Volume Físico")
    
    # Autoridades ISAAR-CPF
    authorities = models.ManyToManyField(Authority, blank=True, verbose_name="Atores / Envolvidos")
    
    # Digitalização
    is_digitized = models.BooleanField(default=False, verbose_name="Digitalizado?")
    digital_file_code = models.CharField(max_length=255, blank=True, null=True, verbose_name="Código do Arquivo Digital / Link")
    
    # Controle de Segurança / Acesso Mandatório
    ACCESS_LEVELS = [
        ('OSTENSIVO', 'Ostensivo'),
        ('RESTRITO', 'Restrito'),
    ]
    access_level = models.CharField(
        max_length=20,
        choices=ACCESS_LEVELS,
        default='OSTENSIVO',
        db_index=True,
        verbose_name="Nível de Acesso"
    )

    WORKFLOW_STATUS = [
        ('RASCUNHO', 'Rascunho'),
        ('EM_REVISAO', 'Em Revisão'),
        ('HOMOLOGADO', 'Homologado'),
    ]
    workflow_status = models.CharField(
        max_length=20,
        choices=WORKFLOW_STATUS,
        default='RASCUNHO',
        db_index=True,
        verbose_name="Status no Fluxo"
    )
    
    # Observações genéricas
    notes = models.TextField(blank=True, null=True, verbose_name="Observações")
    
    # O coração da modularidade (Guarda apenas os dados preenchidos)
    specific_metadata = models.JSONField(
        default=dict, 
        blank=True, 
        verbose_name="Metadados Específicos", 
        help_text="Armazena os dados."
    )

    history = HistoricalRecords() # Trilha de Auditoria

    class Meta:
        verbose_name = "Documento"
        verbose_name_plural = "Documentos"
        ordering = ['-date_produced']
        permissions = [
            ("can_review_document", "Pode revisar documentos"),
            ("can_homologate_document", "Pode homologar/publicar documentos"),
            ("can_change_access_level", "Pode alterar grau de sigilo (Ostensivo/Restrito)"),
        ]

    def __str__(self):
        return f"{self.species.name} - {self.identifier} ({self.date_produced})"

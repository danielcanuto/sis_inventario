from django.contrib import admin, messages
from django.db import IntegrityError
from simple_history.admin import SimpleHistoryAdmin
from .models import Location, Box, DocumentSpecies, ConservationState, Document, MetadataFieldDef, ActorProfile, Authority, AuthorityRole, ProducingUnit

@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(Box)
class BoxAdmin(admin.ModelAdmin):
    list_display = ('code', 'location')
    search_fields = ('code',)
    list_filter = ('location',)

@admin.register(MetadataFieldDef)
class MetadataFieldDefAdmin(admin.ModelAdmin):
    list_display = ('label', 'name', 'field_type')
    search_fields = ('label', 'name')

# Agora possui Auditoria
@admin.register(DocumentSpecies)
class DocumentSpeciesAdmin(SimpleHistoryAdmin):
    list_display = ('name',)
    search_fields = ('name',)
    filter_horizontal = ('fields',) # Mostra um seletor visual super fácil no Django Admin

@admin.register(ConservationState)
class ConservationStateAdmin(admin.ModelAdmin):
    list_display = ('name',)

@admin.register(ProducingUnit)
class ProducingUnitAdmin(admin.ModelAdmin):
    list_display = ('sigla', 'name', 'description')
    search_fields = ('name', 'sigla')

# --- AUTORIDADES (PARTY/ROLE) ---
@admin.register(ActorProfile)
class ActorProfileAdmin(admin.ModelAdmin):
    list_display = ('name',)

class AuthorityRoleInline(admin.TabularInline):
    model = AuthorityRole
    extra = 1

@admin.action(description='Mesclar Autoridades (Juntar na primeira selecionada)')
def merge_authorities(modeladmin, request, queryset):
    if queryset.count() < 2:
        modeladmin.message_user(request, "Selecione pelo menos 2 autoridades para mesclar.", level=messages.WARNING)
        return

    # O Mestre será a autoridade mais antiga (menor ID)
    authorities = list(queryset.order_by('id'))
    master = authorities[0]
    slaves = authorities[1:]

    docs_merged = 0
    roles_merged = 0

    for slave in slaves:
        # Transferir Documentos
        for doc in slave.document_set.all():
            doc.authorities.add(master)
            docs_merged += 1
            
        # Transferir Perfis (Roles)
        for role in slave.roles.all():
            role.authority = master
            try:
                role.save()
                roles_merged += 1
            except IntegrityError:
                # Se o Mestre já tiver um perfil idêntico com o mesmo identificador, deleta a cópia do slave
                role.delete()

        # Deletar a cópia
        slave.delete()

    modeladmin.message_user(request, f"Mesclagem concluída com sucesso! Todos os registros foram fundidos em: '{master.name}'. ({docs_merged} documentos atualizados, {roles_merged} perfis transferidos).", level=messages.SUCCESS)


@admin.register(Authority)
class AuthorityAdmin(SimpleHistoryAdmin):
    list_display = ('name', 'disambiguation_note', 'entity_type', 'primary_identifier_type', 'primary_identifier')
    list_filter = ('entity_type', 'primary_identifier_type')
    search_fields = ('name', 'primary_identifier', 'disambiguation_note')
    inlines = [AuthorityRoleInline]
    actions = [merge_authorities]

# Agora possui Auditoria
@admin.register(Document)
class DocumentAdmin(SimpleHistoryAdmin):
    list_display = ('identifier', 'species', 'producing_unit', 'title_or_subject', 'date_produced', 'is_digitized')
    list_filter = ('species', 'producing_unit', 'is_digitized', 'conservation_state', 'box')
    search_fields = ('identifier', 'title_or_subject', 'specific_metadata')
    
    fieldsets = (
        ('Classificação', {
            'fields': ('species', 'producing_unit', 'identifier', 'date_produced', 'title_or_subject')
        }),
        ('Atores Envolvidos (ISAAR-CPF)', {
            'fields': ('authorities',),
            'description': 'Entidades (Servidores, Alunos, Órgãos) que se relacionam com este documento.'
        }),
        ('Guarda e Conservação', {
            'fields': ('conservation_state', 'box')
        }),
        ('Acesso e Digital', {
            'fields': ('is_digitized', 'digital_file_code')
        }),
        ('Metadados Avançados e Integração', {
            'fields': ('specific_metadata', 'notes'),
            'description': 'Esses dados são populados de acordo com os Campos Optativos habilitados para a Espécie.'
        }),
    )

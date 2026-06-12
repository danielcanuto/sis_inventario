from rest_framework import serializers
from .models import Document, DocumentSpecies, MetadataFieldDef, Authority, AuthorityRole, ConservationState, Box, ProducingUnit

class MetadataFieldDefSerializer(serializers.ModelSerializer):
    class Meta:
        model = MetadataFieldDef
        fields = ['name', 'label', 'field_type', 'choices']

class DocumentSpeciesSerializer(serializers.ModelSerializer):
    fields = MetadataFieldDefSerializer(many=True, read_only=True)
    
    class Meta:
        model = DocumentSpecies
        fields = ['id', 'name', 'description', 'fields']

class AuthorityRoleSerializer(serializers.ModelSerializer):
    profile_name = serializers.CharField(source='profile.name', read_only=True)
    
    class Meta:
        model = AuthorityRole
        fields = ['id', 'profile', 'profile_name', 'specific_identifier_type', 'specific_identifier']

class AuthoritySerializer(serializers.ModelSerializer):
    roles = AuthorityRoleSerializer(many=True, read_only=True)
    
    class Meta:
        model = Authority
        fields = ['id', 'name', 'disambiguation_note', 'entity_type', 'primary_identifier_type', 'primary_identifier', 'roles']

class BoxRelatedField(serializers.RelatedField):
    def to_representation(self, value):
        return value.code
        
    def to_internal_value(self, data):
        if not data:
            return None
        # Suporta apenas IDs numéricos de APIs legadas quando passados como inteiro puro
        if isinstance(data, int):
            try:
                return Box.objects.get(pk=data)
            except Box.DoesNotExist:
                pass
        # Busca a caixa existente pelo código (string) ou cria uma nova caixa dinamicamente
        box_instance, _ = Box.objects.get_or_create(code=str(data).strip())
        return box_instance

class ProducingUnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProducingUnit
        fields = ['id', 'name', 'sigla', 'description']

class DocumentSerializer(serializers.ModelSerializer):
    species_detail = DocumentSpeciesSerializer(source='species', read_only=True)
    producing_unit_detail = ProducingUnitSerializer(source='producing_unit', read_only=True)
    authorities_detail = AuthoritySerializer(source='authorities', many=True, read_only=True)
    box = BoxRelatedField(queryset=Box.objects.all(), required=False, allow_null=True)
    
    class Meta:
        model = Document
        fields = [
            'id', 'species', 'species_detail', 'producing_unit', 'producing_unit_detail',
            'identifier', 'date_produced', 'title_or_subject', 'authorities', 'authorities_detail', 
            'conservation_state', 'box', 'is_digitized', 'digital_file_code', 
            'access_level', 'notes', 'specific_metadata'
        ]

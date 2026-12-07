from rest_framework import serializers
from .models import Document, DocumentSpecies, MetadataFieldDef, Authority, AuthorityRole, ConservationState, Box, ProducingUnit

class MetadataFieldDefSerializer(serializers.ModelSerializer):
    class Meta:
        model = MetadataFieldDef
        fields = ['id', 'name', 'label', 'field_type', 'choices']
        extra_kwargs = {
            'name': {
                'validators': []
            }
        }

class DocumentSpeciesSerializer(serializers.ModelSerializer):
    fields = MetadataFieldDefSerializer(many=True, required=False)
    
    class Meta:
        model = DocumentSpecies
        fields = ['id', 'name', 'description', 'fields']

    def create(self, validated_data):
        fields_data = self.initial_data.get('fields', [])
        species = DocumentSpecies.objects.create(
            name=validated_data.get('name'),
            description=validated_data.get('description', '')
        )
        self._save_fields(species, fields_data)
        return species

    def update(self, instance, validated_data):
        fields_data = self.initial_data.get('fields', [])
        instance.name = validated_data.get('name', instance.name)
        instance.description = validated_data.get('description', instance.description)
        instance.save()
        
        instance.fields.clear()
        self._save_fields(instance, fields_data)
        return instance

    def _save_fields(self, species, fields_data):
        for field_item in fields_data:
            name = field_item.get('name')
            if not name:
                continue
            label = field_item.get('label', name)
            field_type = field_item.get('field_type', 'text')
            choices = field_item.get('choices')
            
            field_obj, created = MetadataFieldDef.objects.update_or_create(
                name=name,
                defaults={
                    'label': label,
                    'field_type': field_type,
                    'choices': choices
                }
            )
            species.fields.add(field_obj)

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
            'access_level', 'workflow_status', 'notes', 'specific_metadata'
        ]

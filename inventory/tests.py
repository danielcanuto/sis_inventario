from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework import status
from inventory.models import Document, DocumentSpecies, MetadataFieldDef

User = get_user_model()

class CodexLocusTestCase(APITestCase):

    def setUp(self):
        # Criar usuário para testes
        self.username = "testoperator"
        self.password = "Secr3tP@ssword!"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="operator@codexlocus.com"
        )
        
        # Criar Espécie Documental base
        self.species = DocumentSpecies.objects.create(
            name="Portaria",
            description="Atos de pessoal institucional"
        )
        
        # Criar Campo de Metadado Dinâmico
        self.field = MetadataFieldDef.objects.create(
            name="tipo_ato",
            label="Tipo de Ato",
            field_type="text"
        )
        self.species.fields.add(self.field)

        # Criar documentos de teste (Ostensivo e Restrito)
        self.doc_public = Document.objects.create(
            species=self.species,
            identifier="001/2026",
            title_or_subject="Nomeação de Servidor Efetivo",
            access_level="OSTENSIVO",
            specific_metadata={"tipo_ato": "Nomeação"}
        )
        
        self.doc_restricted = Document.objects.create(
            species=self.species,
            identifier="002/2026",
            title_or_subject="Sindicância Administrativa Interna",
            access_level="RESTRITO",
            specific_metadata={"tipo_ato": "Sindicância"}
        )

    def test_jwt_authentication_flow(self):
        """Testa a geração e autenticação usando tokens JWT"""
        url = reverse('token_obtain_pair')
        
        # 1. Falha de login por credenciais erradas
        response = self.client.post(url, {
            "username": self.username,
            "password": "wrongpassword"
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        # 2. Sucesso de login com credenciais corretas
        response = self.client.post(url, {
            "username": self.username,
            "password": self.password
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_unauthenticated_access_level_filter(self):
        """Garante que usuários não autenticados só visualizem acervo OSTENSIVO"""
        url = reverse('inventory:api-document-list')
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Trata paginação (DRF StandardResultsSetPagination retorna 'results')
        results = response.data.get('results', response.data)
        
        # Deve retornar apenas 1 documento (o público)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['identifier'], self.doc_public.identifier)
        self.assertEqual(results[0]['access_level'], "OSTENSIVO")

    def test_authenticated_access_level_filter(self):
        """Garante que usuários autenticados visualizem todo o acervo (Ostensivo e Restrito)"""
        # Obter Token JWT
        token_url = reverse('token_obtain_pair')
        token_res = self.client.post(token_url, {
            "username": self.username,
            "password": self.password
        })
        access_token = token_res.data['access']
        
        # Configurar Cabeçalho de Autorização
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        
        # Chamar listagem
        url = reverse('inventory:api-document-list')
        response = self.client.get(url)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        results = response.data.get('results', response.data)
        
        # Deve retornar ambos os documentos
        self.assertEqual(len(results), 2)
        identifiers = [doc['identifier'] for doc in results]
        self.assertIn(self.doc_public.identifier, identifiers)
        self.assertIn(self.doc_restricted.identifier, identifiers)

    def test_dynamic_json_metadata_filtering(self):
        """Valida a filtragem dinâmica baseada nos campos do JSONField"""
        # Autenticar operador
        token_url = reverse('token_obtain_pair')
        token_res = self.client.post(token_url, {
            "username": self.username,
            "password": self.password
        })
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token_res.data["access"]}')
        
        # Buscar por tipo_ato específico
        url = reverse('inventory:api-document-list')
        
        # 1. Filtro com correspondência
        response_match = self.client.get(url, {'specific_metadata__tipo_ato': 'Nomeação'})
        results_match = response_match.data.get('results', response_match.data)
        self.assertEqual(len(results_match), 1)
        self.assertEqual(results_match[0]['identifier'], self.doc_public.identifier)

        # 2. Filtro sem correspondência
        response_empty = self.client.get(url, {'specific_metadata__tipo_ato': 'Exoneração'})
        results_empty = response_empty.data.get('results', response_empty.data)
        self.assertEqual(len(results_empty), 0)

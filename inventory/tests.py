from django.urls import reverse
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework.test import APITestCase
from rest_framework import status
from accounts.roles import (
    ROLE_ESTAGIARIO,
    ROLE_HOMOLOGADOR,
    ROLE_PESQUISADOR,
    ROLE_SUPERVISOR,
    sync_roles,
)
from inventory.models import Document, DocumentSpecies, MetadataFieldDef

User = get_user_model()

class CodexLocusTestCase(APITestCase):

    def setUp(self):
        sync_roles()

        # Criar usuário operador (Estagiário) para testes
        self.username = "testoperator"
        self.password = "Secr3tP@ssword!"
        self.user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="operator@codexlocus.com"
        )
        self.user.groups.add(Group.objects.get(name=ROLE_ESTAGIARIO))
        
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

        # Criar documentos de teste (Ostensivo Homologado e Restrito)
        self.doc_public = Document.objects.create(
            species=self.species,
            identifier="001/2026",
            title_or_subject="Nomeação de Servidor Efetivo",
            access_level="OSTENSIVO",
            workflow_status="HOMOLOGADO",
            specific_metadata={"tipo_ato": "Nomeação"}
        )
        
        self.doc_restricted = Document.objects.create(
            species=self.species,
            identifier="002/2026",
            title_or_subject="Sindicância Administrativa Interna",
            access_level="RESTRITO",
            workflow_status="EM_REVISAO",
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

    def test_document_species_crud_by_staff_and_non_staff(self):
        """Testa o CRUD de Espécies Documentais por staff e não-staff"""
        url = reverse('inventory:api-species-list')
        
        # 1. Tentar criar como não-autenticado (deve falhar)
        res_unauth = self.client.post(url, {
            "name": "Nova Espécie",
            "description": "Qualquer coisa",
            "fields": []
        }, format='json')
        self.assertEqual(res_unauth.status_code, status.HTTP_401_UNAUTHORIZED)
        
        # 2. Tentar criar como autenticado mas não-staff (deve falhar)
        token_url = reverse('token_obtain_pair')
        token_res = self.client.post(token_url, {
            "username": self.username,
            "password": self.password
        })
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token_res.data["access"]}')
        
        res_non_staff = self.client.post(url, {
            "name": "Nova Espécie",
            "description": "Qualquer coisa",
            "fields": []
        }, format='json')
        self.assertEqual(res_non_staff.status_code, status.HTTP_403_FORBIDDEN)
        
        # 3. Dar permissão de staff e tentar criar
        self.user.is_staff = True
        self.user.save()
        
        # Gerar novo token para atualizar claims se necessário (ou o middleware do django lê do BD diretamente)
        res_staff = self.client.post(url, {
            "name": "Resoluções",
            "description": "Atos decisórios de órgãos colegiados",
            "fields": [
                {
                    "name": "tipo_resolucao",
                    "label": "Tipo de Resolução",
                    "field_type": "select",
                    "choices": "Interna, Externa"
                }
            ]
        }, format='json')
        
        self.assertEqual(res_staff.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_staff.data['name'], "Resoluções")
        self.assertEqual(len(res_staff.data['fields']), 1)
        self.assertEqual(res_staff.data['fields'][0]['name'], "tipo_resolucao")
        
        # 4. Editar espécie
        edit_url = reverse('inventory:api-species-detail', args=[res_staff.data['id']])
        res_edit = self.client.put(edit_url, {
            "name": "Resoluções Editadas",
            "description": "Descrição atualizada",
            "fields": [
                {
                    "name": "tipo_resolucao",
                    "label": "Tipo Atualizado",
                    "field_type": "text"
                },
                {
                    "name": "novo_campo",
                    "label": "Novo Campo Adicional",
                    "field_type": "date"
                }
            ]
        }, format='json')
        self.assertEqual(res_edit.status_code, status.HTTP_200_OK)
        self.assertEqual(res_edit.data['name'], "Resoluções Editadas")
        self.assertEqual(len(res_edit.data['fields']), 2)
        
        # 5. Excluir espécie
        res_delete = self.client.delete(edit_url)
        self.assertEqual(res_delete.status_code, status.HTTP_204_NO_CONTENT)

    def _authenticate(self, username, password):
        token_url = reverse('token_obtain_pair')
        token_res = self.client.post(token_url, {"username": username, "password": password})
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token_res.data["access"]}')

    def test_current_user_me_endpoint(self):
        """Retorna perfis e permissões efetivas em /api/accounts/me/"""
        self._authenticate(self.username, self.password)
        res = self.client.get(reverse('accounts:current-user'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['username'], self.username)
        self.assertIn(ROLE_ESTAGIARIO, res.data['roles'])
        self.assertTrue(res.data['is_archive_staff'])
        self.assertIn('inventory.add_document', res.data['permissions'])

    def test_pesquisador_visibility_and_write_restrictions(self):
        """Pesquisador só vê OSTENSIVO+HOMOLOGADO e não pode escrever em Document"""
        pesquisador = User.objects.create_user(username="pesq", password=self.password)
        pesquisador.groups.add(Group.objects.get(name=ROLE_PESQUISADOR))
        Document.objects.create(
            species=self.species,
            identifier="003/2026",
            title_or_subject="Rascunho Ostensivo",
            access_level="OSTENSIVO",
            workflow_status="RASCUNHO",
        )

        self._authenticate("pesq", self.password)
        url = reverse('inventory:api-document-list')

        res_list = self.client.get(url)
        results = res_list.data.get('results', res_list.data)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['identifier'], self.doc_public.identifier)

        res_create = self.client.post(url, {
            "species": self.species.id,
            "identifier": "004/2026",
            "title_or_subject": "Tentativa",
        }, format='json')
        self.assertEqual(res_create.status_code, status.HTTP_403_FORBIDDEN)

    def test_estagiario_workflow_and_security_restrictions(self):
        """Estagiário cria rascunho, mas não homologa, não classifica RESTRITO e não exclui"""
        self._authenticate(self.username, self.password)
        url = reverse('inventory:api-document-list')

        # Cria rascunho ostensivo com sucesso
        res_ok = self.client.post(url, {
            "species": self.species.id,
            "identifier": "005/2026",
            "title_or_subject": "Portaria em Rascunho",
            "access_level": "OSTENSIVO",
            "workflow_status": "RASCUNHO",
        }, format='json')
        self.assertEqual(res_ok.status_code, status.HTTP_201_CREATED)
        doc_id = res_ok.data['id']

        # Bloqueado ao tentar homologar
        detail_url = reverse('inventory:api-document-detail', args=[doc_id])
        res_homolog = self.client.patch(detail_url, {"workflow_status": "HOMOLOGADO"}, format='json')
        self.assertEqual(res_homolog.status_code, status.HTTP_403_FORBIDDEN)

        # Bloqueado ao tentar tornar RESTRITO
        res_restrict = self.client.patch(detail_url, {"access_level": "RESTRITO"}, format='json')
        self.assertEqual(res_restrict.status_code, status.HTTP_403_FORBIDDEN)

        # Bloqueado ao tentar excluir
        res_del = self.client.delete(detail_url)
        self.assertEqual(res_del.status_code, status.HTTP_403_FORBIDDEN)

    def test_homologador_can_homologate_restrict_and_delete(self):
        """Homologador pode homologar, alterar sigilo para RESTRITO e excluir"""
        homologador = User.objects.create_user(username="homol", password=self.password)
        homologador.groups.add(Group.objects.get(name=ROLE_HOMOLOGADOR))
        draft = Document.objects.create(
            species=self.species,
            identifier="006/2026",
            title_or_subject="Para Homologar",
            access_level="OSTENSIVO",
            workflow_status="EM_REVISAO",
        )

        self._authenticate("homol", self.password)
        detail_url = reverse('inventory:api-document-detail', args=[draft.id])

        res_patch = self.client.patch(detail_url, {
            "workflow_status": "HOMOLOGADO",
            "access_level": "RESTRITO",
        }, format='json')
        self.assertEqual(res_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(res_patch.data['workflow_status'], "HOMOLOGADO")
        self.assertEqual(res_patch.data['access_level'], "RESTRITO")

        res_del = self.client.delete(detail_url)
        self.assertEqual(res_del.status_code, status.HTTP_204_NO_CONTENT)

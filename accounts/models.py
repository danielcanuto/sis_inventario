from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    # Add any additional fields for gov.br or system-specific roles here
    cpf = models.CharField(max_length=14, unique=True, null=True, blank=True)

    def get_roles(self):
        """Retorna a lista de nomes dos perfis (Groups) atribuídos ao usuário."""
        return list(self.groups.values_list("name", flat=True))

    def has_role(self, role_name: str) -> bool:
        """Verifica se o usuário pertence a um perfil específico (ou é superuser)."""
        if self.is_superuser:
            return True
        return self.groups.filter(name=role_name).exists()

    @property
    def is_archive_staff(self) -> bool:
        """Indica se o usuário faz parte da equipe interna do arquivo."""
        from accounts.roles import ARCHIVE_STAFF_ROLES

        if self.is_superuser or self.is_staff:
            return True
        return self.groups.filter(name__in=ARCHIVE_STAFF_ROLES).exists()

    def __str__(self):
        return self.username

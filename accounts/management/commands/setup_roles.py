from django.core.management.base import BaseCommand
from accounts.roles import sync_roles


class Command(BaseCommand):
    help = "Cria ou atualiza os 5 grupos de perfil de acesso (RBAC) do Codex Locus."

    def handle(self, *args, **options):
        results = sync_roles()
        for role_name, info in results.items():
            status_label = "criado" if info["created"] else "atualizado"
            self.stdout.write(
                self.style.SUCCESS(
                    f"Perfil '{role_name}' {status_label} ({info['permissions_count']} permissões)."
                )
            )

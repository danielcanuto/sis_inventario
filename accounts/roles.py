from django.contrib.auth.models import Group, Permission

ROLE_PESQUISADOR = "Pesquisador"
ROLE_ESTAGIARIO = "Estagiário"
ROLE_SUPERVISOR = "Supervisor"
ROLE_HOMOLOGADOR = "Homologador"
ROLE_ADMINISTRADOR = "Administrador"

ARCHIVE_STAFF_ROLES = (
    ROLE_ESTAGIARIO,
    ROLE_SUPERVISOR,
    ROLE_HOMOLOGADOR,
    ROLE_ADMINISTRADOR,
)

# Mapa declarativo de permissões por perfil (app_label.codename)
ROLE_PERMISSIONS = {
    ROLE_PESQUISADOR: [
        "inventory.view_document",
        "inventory.view_documentspecies",
        "inventory.view_producingunit",
        "inventory.view_box",
    ],
    ROLE_ESTAGIARIO: [
        "inventory.view_document",
        "inventory.add_document",
        "inventory.change_document",
        "inventory.view_documentspecies",
        "inventory.view_producingunit",
        "inventory.add_producingunit",
        "inventory.view_authority",
        "inventory.add_authority",
        "inventory.change_authority",
        "inventory.view_box",
        "inventory.add_box",
    ],
    ROLE_SUPERVISOR: [
        "inventory.view_document",
        "inventory.add_document",
        "inventory.change_document",
        "inventory.can_review_document",
        "inventory.view_documentspecies",
        "inventory.view_producingunit",
        "inventory.add_producingunit",
        "inventory.change_producingunit",
        "inventory.view_authority",
        "inventory.add_authority",
        "inventory.change_authority",
        "inventory.delete_authority",
        "inventory.view_box",
        "inventory.add_box",
        "inventory.change_box",
    ],
    ROLE_HOMOLOGADOR: [
        "inventory.view_document",
        "inventory.add_document",
        "inventory.change_document",
        "inventory.delete_document",
        "inventory.can_review_document",
        "inventory.can_homologate_document",
        "inventory.can_change_access_level",
        "inventory.view_documentspecies",
        "inventory.view_producingunit",
        "inventory.add_producingunit",
        "inventory.change_producingunit",
        "inventory.view_authority",
        "inventory.add_authority",
        "inventory.change_authority",
        "inventory.delete_authority",
        "inventory.view_box",
        "inventory.add_box",
        "inventory.change_box",
    ],
    ROLE_ADMINISTRADOR: [
        "inventory.view_document",
        "inventory.add_document",
        "inventory.change_document",
        "inventory.delete_document",
        "inventory.can_review_document",
        "inventory.can_homologate_document",
        "inventory.can_change_access_level",
        "inventory.view_documentspecies",
        "inventory.add_documentspecies",
        "inventory.change_documentspecies",
        "inventory.delete_documentspecies",
        "inventory.view_producingunit",
        "inventory.add_producingunit",
        "inventory.change_producingunit",
        "inventory.delete_producingunit",
        "inventory.view_authority",
        "inventory.add_authority",
        "inventory.change_authority",
        "inventory.delete_authority",
        "inventory.view_box",
        "inventory.add_box",
        "inventory.change_box",
        "inventory.delete_box",
    ],
}


def sync_roles():
    """
    Cria ou atualiza de forma idempotente os 5 grupos de perfil do sistema
    e vincula suas permissões Django correspondentes.
    """
    results = {}
    for role_name, perm_codes in ROLE_PERMISSIONS.items():
        group, created = Group.objects.get_or_create(name=role_name)
        perms = []
        for code in perm_codes:
            app_label, codename = code.split(".", 1)
            perm = Permission.objects.filter(
                content_type__app_label=app_label,
                codename=codename,
            ).first()
            if perm is not None:
                perms.append(perm)
        group.permissions.set(perms)
        results[role_name] = {"created": created, "permissions_count": len(perms)}
    return results

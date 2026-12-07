from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class CurrentUserSerializer(serializers.ModelSerializer):
    roles = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()
    is_archive_staff = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "cpf",
            "is_staff",
            "is_superuser",
            "is_archive_staff",
            "roles",
            "permissions",
        ]
        read_only_fields = fields

    def get_roles(self, obj):
        return obj.get_roles()

    def get_permissions(self, obj):
        return sorted(obj.get_all_permissions())

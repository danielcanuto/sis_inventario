from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import CurrentUserSerializer


class CurrentUserView(APIView):
    """Retorna os dados, perfis (roles) e permissões efetivas do usuário autenticado."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = CurrentUserSerializer(request.user)
        return Response(serializer.data)

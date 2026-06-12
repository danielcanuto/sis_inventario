from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    # Add any additional fields for gov.br or system-specific roles here
    cpf = models.CharField(max_length=14, unique=True, null=True, blank=True)
    
    def __str__(self):
        return self.username

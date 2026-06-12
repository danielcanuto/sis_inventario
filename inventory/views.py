from django.shortcuts import render
from django.urls import reverse_lazy
from django.http import JsonResponse
from django.views.generic import CreateView, UpdateView, DeleteView
from .models import Document, DocumentSpecies
from .forms import DocumentForm

def document_list(request):
    documents = Document.objects.all().select_related('species', 'box', 'conservation_state')
    
    context = {
        'documents': documents
    }
    return render(request, 'inventory/list.html', context)

# --- API PARA O FORMULÁRIO DINÂMICO ---
def get_species_schema(request, species_id):
    try:
        species = DocumentSpecies.objects.prefetch_related('fields').get(id=species_id)
        # Transforma os campos relacionais no formato JSON que o frontend já entende
        schema = [
            {'name': field.name, 'label': field.label, 'type': field.field_type} 
            for field in species.fields.all()
        ]
        return JsonResponse({'schema': schema})
    except DocumentSpecies.DoesNotExist:
        return JsonResponse({'schema': []}, status=404)

# --- CRUD VIEWS ---
class DocumentCreateView(CreateView):
    model = Document
    form_class = DocumentForm
    template_name = 'inventory/document_form.html'
    success_url = reverse_lazy('inventory:document_list')

class DocumentUpdateView(UpdateView):
    model = Document
    form_class = DocumentForm
    template_name = 'inventory/document_form.html'
    success_url = reverse_lazy('inventory:document_list')

class DocumentDeleteView(DeleteView):
    model = Document
    template_name = 'inventory/document_confirm_delete.html'
    success_url = reverse_lazy('inventory:document_list')



from django.shortcuts import render
from inventory.models import Document

def index(request):
    total_docs = Document.objects.count()
    digitized_count = Document.objects.filter(is_digitized=True).count()
    
    digitized_pct = 0
    if total_docs > 0:
        digitized_pct = int((digitized_count / total_docs) * 100)
        
    context = {
        'total_docs': total_docs,
        'digitized_pct': digitized_pct
    }
    return render(request, 'index.html', context)

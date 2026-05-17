from rest_framework import serializers

from .models import Certificate


class CertificateSerializer(serializers.ModelSerializer):
    verification_url = serializers.ReadOnlyField()

    class Meta:
        model = Certificate
        fields = ("id", "student", "enrollment", "issued_at", "certificate_id", "pdf_file", "verification_url")

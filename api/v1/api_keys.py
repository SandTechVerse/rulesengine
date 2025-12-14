from flask import Blueprint, request
from services.api_key_service import ApiKeyService
from common.responses import success_response, error_response

api_keys_bp = Blueprint('api_keys_v1', __name__)

@api_keys_bp.route('/', methods=['GET'])
def get_dashboard():
    try:
        data = ApiKeyService.get_dashboard_data()
        return success_response(data=data)
    except Exception as e:
        return error_response(str(e))

@api_keys_bp.route('/', methods=['POST'])
def create_key():
    try:
        data = ApiKeyService.create_key()
        return success_response(message="Key created", data=data)
    except Exception as e:
        return error_response(str(e))

@api_keys_bp.route('/<int:key_id>', methods=['PUT'])
def update_key(key_id):
    try:
        data = request.json
        updated = ApiKeyService.update_key(key_id, data)
        return success_response(message="Key updated", data=updated)
    except Exception as e:
        return error_response(str(e))

@api_keys_bp.route('/<int:key_id>/revoke', methods=['POST'])
def revoke_key(key_id):
    try:
        updated = ApiKeyService.revoke_key(key_id)
        return success_response(message="Key revoked", data=updated)
    except Exception as e:
        return error_response(str(e))

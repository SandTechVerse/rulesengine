from flask import Blueprint, request
from services.settings_service import SettingsService
from common.responses import success_response, error_response

settings_bp = Blueprint('settings_v1', __name__)

@settings_bp.route('/', methods=['GET'])
def get_settings():
    try:
        settings = SettingsService.get_settings()
        return success_response(data=settings.to_dict())
    except Exception as e:
        return error_response(str(e))

@settings_bp.route('/', methods=['POST'])
def update_settings():
    try:
        data = request.json
        settings = SettingsService.update_settings(data)
        return success_response(message="Settings updated successfully", data=settings.to_dict())
    except Exception as e:
        return error_response(str(e))

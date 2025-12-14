from flask import Blueprint, request
from services.access_service import AccessService
from common.responses import success_response, error_response

access_bp = Blueprint('access_v1', __name__)

@access_bp.route('/', methods=['GET'])
def get_dashboard():
    try:
        data = AccessService.get_dashboard_data()
        return success_response(data=data)
    except Exception as e:
        return error_response(str(e))

@access_bp.route('/config', methods=['POST'])
def update_config():
    try:
        data = request.json
        config = AccessService.update_config(data)
        return success_response(message="Configuration updated", data=config)
    except Exception as e:
        return error_response(str(e))

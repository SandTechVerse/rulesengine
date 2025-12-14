from flask import Blueprint, request, jsonify
from services.workflow_service import WorkflowService
from common.responses import success_response, error_response

api_bp = Blueprint('api_v1', __name__, url_prefix='/api/v1')

@api_bp.route('/workflows', methods=['GET'])
def list_workflows():
    workflows = WorkflowService.get_all_workflows()
    return success_response([w.to_dict() for w in workflows])

@api_bp.route('/workflows', methods=['POST'])
def create_workflow():
    data = request.json
    try:
        wf = WorkflowService.create_workflow(
            name=data.get('name', 'Untitled'),
            schema=data.get('schema', {}),
            description=data.get('description'),
            status=data.get('status', 'Draft')
        )
        return success_response(wf.to_dict(), "Workflow created", 201)
    except Exception as e:
        return error_response(str(e))

@api_bp.route('/workflows/<int:wf_id>', methods=['GET'])
def get_workflow(wf_id):
    wf = WorkflowService.get_workflow_by_id(wf_id)
    if not wf:
        return error_response("Workflow not found", 404)
    return success_response(wf.to_dict())

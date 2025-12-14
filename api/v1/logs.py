from flask import Blueprint, jsonify, request
from models.execution import ExecutionLog
from extensions import db
from sqlalchemy import or_

logs_bp = Blueprint('logs_api', __name__)

@logs_bp.route('/', methods=['GET'])
def get_logs():
    """Fetch execution logs with pagination and filtering."""
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 10, type=int)
    status = request.args.get('status')
    search = request.args.get('search')
    
    query = ExecutionLog.query.order_by(ExecutionLog.timestamp.desc())

    if status and status != 'All':
        query = query.filter(ExecutionLog.status == status)
    
    if search:
        search_filter = or_(
            ExecutionLog.id.cast(db.String).like(f'%{search}%'),
            ExecutionLog.rule_path.ilike(f'%{search}%'),
            ExecutionLog.triggered_by.ilike(f'%{search}%')
        )
        query = query.filter(search_filter)

    pagination = query.paginate(page=page, per_page=limit, error_out=False)

    logs_data = [log.to_dict() for log in pagination.items]

    return jsonify({
        'logs': logs_data,
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page
    })

@logs_bp.route('/<int:log_id>', methods=['GET'])
def get_log_details(log_id):
    """Fetch details for a specific log entry."""
    log = ExecutionLog.query.get_or_404(log_id)
    return jsonify(log.to_dict())

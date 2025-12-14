from flask import Blueprint, jsonify, request
from extensions import db
from extensions import db
from models.rules import Rule, RuleGroup
from common.auth import require_api_key

rules_bp = Blueprint('rules_api', __name__)

@rules_bp.route('/tree', methods=['GET'])
def get_rule_tree():
    """Fetch the hierarchical structure of rules and groups."""
    # Fetch top-level groups (those without a parent)
    root_groups = RuleGroup.query.filter_by(parent_group_id=None).all()
    return jsonify([group.to_dict() for group in root_groups])

@rules_bp.route('/<int:rule_id>', methods=['GET'])
def get_rule(rule_id):
    rule = Rule.query.get_or_404(rule_id)
    return jsonify(rule.to_dict())

@rules_bp.route('/', methods=['POST'])
def create_rule():
    data = request.json
    try:
        new_rule = Rule(
            group_id=data['group_id'],
            name=data['name'],
            description=data.get('description'),
            priority=data.get('priority', 10),
            category=data.get('category', 'basic'),
            status=data.get('status', 'Draft'),
            conditions=data.get('conditions', {}),
            actions=data.get('actions', {})
        )
        db.session.add(new_rule)
        db.session.commit()
        return jsonify(new_rule.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@rules_bp.route('/<int:rule_id>', methods=['PUT'])
def update_rule(rule_id):
    rule = Rule.query.get_or_404(rule_id)
    data = request.json
    try:
        if 'name' in data: rule.name = data['name']
        if 'description' in data: rule.description = data['description']
        if 'priority' in data: rule.priority = data['priority']
        if 'category' in data: rule.category = data['category']
        if 'status' in data: rule.status = data['status']
        if 'conditions' in data: rule.conditions = data['conditions']
        if 'actions' in data: rule.actions = data['actions']
        
        db.session.commit()
        return jsonify(rule.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@rules_bp.route('/<int:rule_id>', methods=['DELETE'])
def delete_rule(rule_id):
    rule = Rule.query.get_or_404(rule_id)
    try:
        db.session.delete(rule)
        db.session.commit()
        return jsonify({'message': 'Rule deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@rules_bp.route('/groups', methods=['POST'])
def create_group():
    data = request.json
    try:
        new_group = RuleGroup(
            name=data['name'],
            parent_group_id=data.get('parent_group_id'),
            level=data.get('level', 0)
        )
        db.session.add(new_group)
        db.session.commit()
        return jsonify(new_group.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

def _execute_rule_helper(rule_id, data, triggered_by):
    """Shared helper for rule execution"""
    from services.execution_service import ExecutionService
    
    # If 'context' key exists, use it. Otherwise, assume the entire body is the context.
    context = data.get('context')
    if context is None:
        context = data
    
    result = ExecutionService.execute_rule(rule_id, context, triggered_by=triggered_by)
    return jsonify(result)

@rules_bp.route('/<int:rule_id>/execute', methods=['POST'])
@require_api_key
def execute_rule_endpoint(rule_id):
    """External API endpoint - requires authentication"""
    from flask import g
    
    data = request.json
    
    # Priority: 1. API Key Name, 2. Header (Explicit Trigger Override)
    triggered_by = g.api_key.name
    
    # Optional: Allow override via header if needed, or append
    explicit_trigger = request.headers.get('X-Triggered-By') or  request.headers.get('User-Agent')
    

    if explicit_trigger:
        triggered_by = f"{triggered_by} via {explicit_trigger}"
    
    return _execute_rule_helper(rule_id, data, triggered_by)

@rules_bp.route('/<int:rule_id>/test', methods=['POST'])
def test_rule_endpoint(rule_id):
    """Internal endpoint for test page - no authentication required"""
    data = request.json
    triggered_by = data.get('triggered_by', 'Test Runner')
    return _execute_rule_helper(rule_id, data, triggered_by)



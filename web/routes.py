from flask import Blueprint, render_template
from services.execution_service import ExecutionService

web_bp = Blueprint('web', __name__)

@web_bp.route('/')
def rules():
    stats = ExecutionService.get_stats_24h()
    return render_template('rules.html', stats=stats)

@web_bp.route('/dashboard')
def dashboard():
    stats = ExecutionService.get_stats_24h()
    recent_logs = ExecutionService.get_recent_logs(limit=10)
    return render_template('dashboard.html', stats=stats, recent_logs=recent_logs)

@web_bp.route('/workflow')
def workflow():
    return render_template('workflow.html')

@web_bp.route('/logs')
def execution_logs():
    return render_template('logs.html')

@web_bp.route('/test')
def test_manager():
    return render_template('test.html')

@web_bp.route('/settings')
def settings():
    return render_template('settings.html')

@web_bp.route('/access')
def access():
    return render_template('access.html')

@web_bp.route('/api_access')
def api_access():
    return render_template('api_keys.html')

@web_bp.route('/partials/rules/basic')
def partial_rule_basic():
    return render_template('partials/_basic_rule_editor.html')

@web_bp.route('/partials/rules/expression')
def partial_rule_expression():
    return render_template('partials/_expression_rule_editor.html')

@web_bp.route('/data-config')
def data_config():
    return render_template('data_config.html')

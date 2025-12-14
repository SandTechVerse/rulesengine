from models.execution import ExecutionLog
from extensions import db
from datetime import datetime, timedelta

class ExecutionService:
    @staticmethod
    def log_execution(status, latency_ms, triggered_by, rule_path, request_payload=None, response_payload=None, trace_id=None, server_node=None, error_details=None, execution_trace=None):
        new_log = ExecutionLog(
            status=status,
            latency_ms=latency_ms,
            triggered_by=triggered_by,
            rule_path=rule_path,
            request_payload=str(request_payload) if request_payload else None,
            response_payload=str(response_payload) if response_payload else None,
            trace_id=trace_id,
            server_node=server_node,
            error_details=error_details,
            execution_trace=execution_trace
        )
        db.session.add(new_log)
        db.session.commit()
        return new_log

    @staticmethod
    def execute_rule(rule_id, context, triggered_by='API'):
        from services.rule_engine import SimpleRuleEngine
        from models.rules import Rule
        import time
        import uuid
        import json
        import platform
        
        start_time = time.time()
        rule = Rule.query.get(rule_id)
        
        trace_id = str(uuid.uuid4())
        server_node = platform.node()
        
        if not rule:
            ExecutionService.log_execution(
                status='Failed',
                latency_ms=0,
                triggered_by=triggered_by,
                rule_path='Unknown',
                request_payload=context,
                response_payload={'error': 'Rule not found'},
                trace_id=trace_id,
                server_node=server_node,
                error_details='Rule not found'
            )
            return {'error': 'Rule not found'}
            
        engine = SimpleRuleEngine()
        try:
            evaluation = engine.evaluate(rule, context)
            status = 'Success' if evaluation.get('result') else 'Failed'
            error_details = None
        except Exception as e:
            evaluation = {'result': False, 'logs': [f"Exception: {str(e)}"], 'action': None}
            status = 'Failed'
            error_details = str(e)
        
        duration_ms = int((time.time() - start_time) * 1000)
        
        # Serialize trace
        execution_trace_json = json.dumps(evaluation.get('logs', []))
        
        ExecutionService.log_execution(
            status=status,
            latency_ms=duration_ms,
            triggered_by=triggered_by,
            rule_path=rule.name,
            request_payload=context,
            response_payload=evaluation,
            trace_id=trace_id,
            server_node=server_node,
            error_details=error_details,
            execution_trace=execution_trace_json
        )
        
        # Inject metadata for frontend
        evaluation['meta'] = {
            'duration_ms': duration_ms,
            'timestamp': datetime.utcnow().isoformat(),
            'trace_id': trace_id
        }
        
        return evaluation

    @staticmethod
    def get_recent_logs(limit=50):
        return ExecutionLog.query.order_by(ExecutionLog.timestamp.desc()).limit(limit).all()

    @staticmethod
    def get_stats_24h():
        since = datetime.utcnow() - timedelta(hours=24)
        total = ExecutionLog.query.filter(ExecutionLog.timestamp >= since).count()
        success = ExecutionLog.query.filter(ExecutionLog.timestamp >= since, ExecutionLog.status == 'Success').count()
        failed = ExecutionLog.query.filter(ExecutionLog.timestamp >= since, ExecutionLog.status == 'Failed').count()
        
        success_rate = (success / total * 100) if total > 0 else 0
        
        # Avg Latency
        logs = ExecutionLog.query.filter(ExecutionLog.timestamp >= since).with_entities(ExecutionLog.latency_ms).all()
        avg_latency = sum([l.latency_ms for l in logs]) / len(logs) if logs else 0
        
        return {
            'total': total,
            'success_rate': round(success_rate, 1),
            'failed': failed,
            'avg_latency': int(avg_latency)
        }

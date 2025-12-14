from models.execution import ExecutionLog
from database import db
from datetime import datetime, timedelta

class ExecutionController:
    @staticmethod
    def log_execution(status, latency_ms, triggered_by, rule_path, request_payload=None, response_payload=None, error_details=None, execution_trace=None):
        import uuid
        import socket
        
        new_log = ExecutionLog(
            status=status,
            latency_ms=latency_ms,
            triggered_by=triggered_by,
            rule_path=rule_path,
            request_payload=str(request_payload) if request_payload else None,
            response_payload=str(response_payload) if response_payload else None,
            trace_id=f"tr_{uuid.uuid4().hex[:8]}", # Generate simple Trace ID
            server_node=socket.gethostname(),       # Capture Hostname
            error_details=str(error_details) if error_details else None,
            execution_trace=str(execution_trace) if execution_trace else None
        )
        db.session.add(new_log)
        db.session.commit()
        return new_log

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

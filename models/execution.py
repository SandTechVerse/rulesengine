from datetime import datetime
from extensions import db

class ExecutionLog(db.Model):
    __tablename__ = 'execution_logs'

    id = db.Column(db.Integer, primary_key=True)
    workflow_id = db.Column(db.Integer, db.ForeignKey('workflows.id'), nullable=True)
    status = db.Column(db.String(20), nullable=False) # Success, Failed, Warning
    latency_ms = db.Column(db.Integer, default=0)
    triggered_by = db.Column(db.String(50), default='Manual')
    request_payload = db.Column(db.Text, nullable=True)
    response_payload = db.Column(db.Text, nullable=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    rule_path = db.Column(db.String(255), nullable=True) # e.g. "Finance > Payment > FraudCheck"
    
    # New Fields for Detailed View
    trace_id = db.Column(db.String(50), nullable=True)
    server_node = db.Column(db.String(50), nullable=True)
    error_details = db.Column(db.Text, nullable=True)
    execution_trace = db.Column(db.Text, nullable=True) # JSON string of steps

    def to_dict(self):
        return {
            'id': self.id,
            'workflow_id': self.workflow_id,
            'status': self.status,
            'latency_ms': self.latency_ms,
            'triggered_by': self.triggered_by,
            'request_payload': self.request_payload,
            'response_payload': self.response_payload,
            'timestamp': self.timestamp.isoformat(),
            'rule_path': self.rule_path,
            'trace_id': self.trace_id,
            'server_node': self.server_node,
            'error_details': self.error_details,
            'execution_trace': self.execution_trace
        }

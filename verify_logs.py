from app import create_app
from extensions import db
from models.execution import ExecutionLog

app = create_app()

with app.app_context():
    # 1. Check count
    count = ExecutionLog.query.count()
    print(f"Total Execution Logs: {count}")

    # 2. Fetch latest
    latest = ExecutionLog.query.order_by(ExecutionLog.timestamp.desc()).first()
    if latest:
        print(f"Latest Log ID: {latest.id}")
        print(f"Latest Log Trace ID: {latest.trace_id}")
        print(f"Latest Log Status: {latest.status}")
        print(f"Latest Log Timestamp: {latest.timestamp}")
    else:
        print("No logs found.")

from models.workflow import Workflow
from database import db
import json

class WorkflowController:
    @staticmethod
    def create_workflow(name, schema, description=None, status='Draft'):
        # Ensure schema is stringified if it's a dict
        if isinstance(schema, dict):
            schema = json.dumps(schema)
            
        new_workflow = Workflow(
            name=name,
            description=description,
            schema_json=schema,
            status=status
        )
        db.session.add(new_workflow)
        db.session.commit()
        return new_workflow

    @staticmethod
    def get_all_workflows():
        return Workflow.query.order_by(Workflow.updated_at.desc()).all()

    @staticmethod
    def get_workflow_by_id(wf_id):
        return Workflow.query.get(wf_id)

    @staticmethod
    def update_workflow(wf_id, data):
        workflow = Workflow.query.get(wf_id)
        if not workflow:
            return None
            
        if 'name' in data: workflow.name = data['name']
        if 'description' in data: workflow.description = data['description']
        if 'schema_json' in data:
            schema = data['schema_json']
            if isinstance(schema, dict):
                schema = json.dumps(schema)
            workflow.schema_json = schema
        if 'status' in data: workflow.status = data['status']
        
        db.session.commit()
        return workflow

    @staticmethod
    def delete_workflow(wf_id):
        workflow = Workflow.query.get(wf_id)
        if workflow:
            db.session.delete(workflow)
            db.session.commit()
            return True
        return False

from datetime import datetime
from extensions import db
from sqlalchemy.orm import relationship

class RuleGroup(db.Model):
    __tablename__ = 'rule_groups'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    workflow_id = db.Column(db.Integer, db.ForeignKey('workflows.id'), nullable=True) # Optional link to workflow
    parent_group_id = db.Column(db.Integer, db.ForeignKey('rule_groups.id'), nullable=True)
    level = db.Column(db.Integer, default=0)
    
    # Relationships
    subgroups = relationship('RuleGroup', backref=db.backref('parent', remote_side=[id]), cascade='all, delete-orphan')
    rules = relationship('Rule', backref='group', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'workflow_id': self.workflow_id,
            'parent_group_id': self.parent_group_id,
            'level': self.level,
            'subgroups': [g.to_dict() for g in self.subgroups],
            'rules': [r.to_dict() for r in self.rules]
        }

class Rule(db.Model):
    __tablename__ = 'rules'

    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey('rule_groups.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(255), nullable=True)
    priority = db.Column(db.Integer, default=10)
    category = db.Column(db.String(50), default='basic') # basic, expression
    status = db.Column(db.String(20), default='Active') # Active, Draft, Disabled
    conditions = db.Column(db.JSON, nullable=True) # Stored as JSON
    actions = db.Column(db.JSON, nullable=True) # Stored as JSON
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'group_id': self.group_id,
            'name': self.name,
            'description': self.description,
            'priority': self.priority,
            'category': self.category,
            'status': self.status,
            'conditions': self.conditions,
            'actions': self.actions,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

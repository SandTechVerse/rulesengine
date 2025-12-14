from datetime import datetime
from extensions import db

class SchemaParameter(db.Model):
    __tablename__ = 'schema_parameters'

    id = db.Column(db.Integer, primary_key=True)
    rule_id = db.Column(db.Integer, db.ForeignKey('rules.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False) # Name unique per rule, enforced via logic or compound index (simplified here)
    type = db.Column(db.String(50), nullable=False)  # String, Integer, Decimal, Boolean, Date
    default_value = db.Column(db.String(200), nullable=True)
    required = db.Column(db.Boolean, default=False)
    description = db.Column(db.Text, nullable=True)
    structure = db.Column(db.Text, nullable=True) # JSON definition for Object/Array types
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'rule_id': self.rule_id,
            'name': self.name,
            'type': self.type,
            'default_value': self.default_value,
            'required': self.required,
            'description': self.description,
            'structure': self.structure,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }


class DataSource(db.Model):
    __tablename__ = 'data_sources'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    connection_string = db.Column(db.String(500), nullable=True)
    type = db.Column(db.String(50), nullable=False) # SQL, API, JSON
    status = db.Column(db.String(20), default='inactive') # active, inactive
    last_checked = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    datasets = db.relationship('Dataset', backref='data_source', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'connection_string': self.connection_string,
            'type': self.type,
            'status': self.status,
            'last_checked': self.last_checked.isoformat() if self.last_checked else None,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class Dataset(db.Model):
    __tablename__ = 'datasets'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    type = db.Column(db.String(50), nullable=False) # Table, View, Procedure, Function
    object_name = db.Column(db.String(200), nullable=False) # The actual table/proc name
    rule_id = db.Column(db.Integer, db.ForeignKey('rules.id'), nullable=False)
    data_source_id = db.Column(db.Integer, db.ForeignKey('data_sources.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'type': self.type,
            'object_name': self.object_name,
            'rule_id': self.rule_id,
            'data_source_id': self.data_source_id,
            'data_source_name': self.data_source.name if self.data_source else None,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

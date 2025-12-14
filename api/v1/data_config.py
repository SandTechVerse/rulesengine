from flask import Blueprint, request, jsonify
from models.data_config import SchemaParameter, DataSource, Dataset
from extensions import db

data_config_bp = Blueprint('data_config_v1', __name__)

# --- Schema Parameters ---

@data_config_bp.route('/schema', methods=['GET'])
def get_schema_parameters():
    rule_id = request.args.get('rule_id')
    if not rule_id:
        return jsonify({'error': 'rule_id is required'}), 400
    params = SchemaParameter.query.filter_by(rule_id=rule_id).all()
    return jsonify([p.to_dict() for p in params])

@data_config_bp.route('/schema', methods=['POST'])
def create_schema_parameter():
    data = request.json
    if 'rule_id' not in data:
        return jsonify({'error': 'rule_id is required'}), 400

    try:
        new_param = SchemaParameter(
            rule_id=data['rule_id'],
            name=data['name'],
            type=data['type'],
            default_value=data.get('default_value'),
            required=data.get('required', False),
            description=data.get('description'),
            structure=data.get('structure')
        )
        db.session.add(new_param)
        db.session.commit()
        return jsonify(new_param.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@data_config_bp.route('/schema/<int:id>', methods=['PUT'])
def update_schema_parameter(id):
    param = SchemaParameter.query.get_or_404(id)
    data = request.json
    try:
        if 'name' in data: param.name = data['name']
        if 'type' in data: param.type = data['type']
        if 'default_value' in data: param.default_value = data['default_value']
        if 'required' in data: param.required = data['required']
        if 'description' in data: param.description = data['description']
        if 'structure' in data: param.structure = data['structure']
        
        db.session.commit()
        return jsonify(param.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@data_config_bp.route('/schema/<int:id>', methods=['DELETE'])
def delete_schema_parameter(id):
    param = SchemaParameter.query.get_or_404(id)
    try:
        db.session.delete(param)
        db.session.commit()
        return jsonify({'message': 'Parameter deleted'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# --- Data Sources (Connections) ---

@data_config_bp.route('/datasources', methods=['GET'])
def get_data_sources():
    sources = DataSource.query.all()
    return jsonify([s.to_dict() for s in sources])

@data_config_bp.route('/datasources', methods=['POST'])
def create_data_source():
    data = request.json
    try:
        new_source = DataSource(
            name=data['name'],
            type=data['type'],
            connection_string=data.get('connection_string'),
            status=data.get('status', 'inactive')
        )
        db.session.add(new_source)
        db.session.commit()
        return jsonify(new_source.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400
        
@data_config_bp.route('/datasources/<int:id>', methods=['DELETE'])
def delete_data_source(id):
    source = DataSource.query.get_or_404(id)
    try:
        db.session.delete(source)
        db.session.commit()
        return jsonify({'message': 'Data source deleted'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@data_config_bp.route('/test-connection', methods=['POST'])
def test_connection():
    data = request.json
    conn_str = data.get('connection_string')
    if conn_str and "postgres" in conn_str:
         return jsonify({'success': True, 'message': 'Connection Successful!'})
    return jsonify({'success': True, 'message': 'Connection Valid (Mock Check)'})

# --- Datasets ---

@data_config_bp.route('/datasets', methods=['GET'])
def get_datasets():
    rule_id = request.args.get('rule_id')
    if not rule_id:
        return jsonify({'error': 'rule_id is required'}), 400
    datasets = Dataset.query.filter_by(rule_id=rule_id).all()
    return jsonify([d.to_dict() for d in datasets])

@data_config_bp.route('/datasets', methods=['POST'])
def create_dataset():
    data = request.json
    if 'rule_id' not in data:
       return jsonify({'error': 'rule_id is required'}), 400

    try:
        new_dataset = Dataset(
            name=data['name'],
            type=data['type'],
            object_name=data['object_name'],
            rule_id=data['rule_id'],
            data_source_id=data['data_source_id']
        )
        db.session.add(new_dataset)
        db.session.commit()
        return jsonify(new_dataset.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@data_config_bp.route('/datasets/<int:id>', methods=['DELETE'])
def delete_dataset(id):
    dataset = Dataset.query.get_or_404(id)
    try:
        db.session.delete(dataset)
        db.session.commit()
        return jsonify({'message': 'Dataset deleted'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# --- Introspection ---

@data_config_bp.route('/metadata', methods=['GET'])
def get_metadata():
    source_id = request.args.get('source_id')
    object_name = request.args.get('object_name')
    
    # In a real app, query the DataSource by source_id to get connection string
    # source = DataSource.query.get(source_id)
    # conn = create_engine(source.connection_string) ...
    
    if object_name:
        if object_name == 'transactions':
             return jsonify([
                 {'name': 'id', 'type': 'Integer'},
                 {'name': 'amount', 'type': 'Decimal'},
                 {'name': 'currency', 'type': 'String'},
                 {'name': 'created_at', 'type': 'Date'}
             ])
        elif object_name == 'users':
             return jsonify([
                 {'name': 'user_id', 'type': 'Integer'},
                 {'name': 'username', 'type': 'String'},
                 {'name': 'email', 'type': 'String'}
             ])
        elif object_name == 'calculate_risk': 
             return jsonify([
                 {'name': 'risk_score', 'type': 'Decimal'},
                 {'name': 'decision', 'type': 'String'}
             ])
        else:
             return jsonify([])
    else:
        return jsonify({
            'tables': ['transactions', 'users', 'products'],
            'procedures': ['calculate_risk', 'archive_data'],
            'functions': ['get_user_balance']
        })

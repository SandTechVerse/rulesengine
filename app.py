from flask import Flask
from extensions import db
import os
from web.routes import web_bp
from api.v1.workflows import api_bp

def create_app():
    app = Flask(__name__)
    
    # Configuration
    basedir = os.path.abspath(os.path.dirname(__file__))
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'rules.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    # Initialize Extensions
    db.init_app(app)
    
    # Register Blueprints
    # Register Blueprints
    from api.v1.settings import settings_bp
    from api.v1.access import access_bp
    from api.v1.api_keys import api_keys_bp
    from api.v1.rules import rules_bp
    
    app.register_blueprint(web_bp)
    app.register_blueprint(api_bp, url_prefix='/api/v1')
    app.register_blueprint(settings_bp, url_prefix='/api/v1/settings')
    app.register_blueprint(access_bp, url_prefix='/api/v1/access')
    app.register_blueprint(api_keys_bp, url_prefix='/api/v1/api_keys')
    app.register_blueprint(rules_bp, url_prefix='/api/v1/rules')
    
    from api.v1.logs import logs_bp
    app.register_blueprint(logs_bp, url_prefix='/api/v1/logs')

    from api.v1.data_config import data_config_bp
    app.register_blueprint(data_config_bp, url_prefix='/api/v1/data-config')
    
    from api.v1.auth import auth_bp
    app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
    
    return app

if __name__ == '__main__':
    app = create_app()
    with app.app_context():
        db.create_all()
    app.run(debug=True)

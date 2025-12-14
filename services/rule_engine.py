class SimpleRuleEngine:
    def evaluate(self, rule, context):
        """
        Evaluate a rule against a given context.
        Returns a dict with result (bool), logs (list of dicts), and action (dict or None).
        """


        logs = []
        logs.append({
            'name': f"Start Evaluation: {rule.name} ({rule.category})",
            'status': 'INFO',
            'duration': '0ms'
        })
        
        if rule.category == 'expression':
            return self._evaluate_expression(rule, context, logs)
        else:
            return self._evaluate_basic(rule, context, logs)

    def _evaluate_expression(self, rule, context, logs):
        conditions = rule.conditions
        script = conditions.get('script')
        if not script:
            return {'result': False, 'logs': logs + [{'name': 'No script found', 'status': 'Failed'}], 'actions': None}
        
        # Helper for Dot Notation
        class ContextWrapper(dict):
            def __getattr__(self, item):
                return self.get(item)

            def __getitem__(self, key):
                val = super().__getitem__(key)
                if isinstance(val, dict):
                    return ContextWrapper(val)
                return val

            def get(self, key, default=None):
                val = super().get(key, default)
                if isinstance(val, dict):
                    return ContextWrapper(val)
                return val
        
        try:
            local_scope = {}
            exec(script, {}, local_scope)
            
            if 'evaluate' in local_scope and callable(local_scope['evaluate']):
                # Wrap context for dot notation support
                wrapped_context = ContextWrapper(context)
                result = local_scope['evaluate'](wrapped_context)
                logs.append({'name': 'Script Execution', 'status': 'Success', 'duration': '0ms'})
                
                if result:
                        return {
                        'result': True,
                        'logs': logs,
                        'action': result
                    }
                else:
                    return {'result': False, 'logs': logs, 'actions': None}
            else:
                return {'result': False, 'logs': logs + [{'name': 'Script missing evaluate(context) function', 'status': 'Failed'}], 'actions': None}

        except Exception as e:
            return {
                'result': False, 
                'logs': logs + [{'name': f"Script Error: {str(e)}", 'status': 'Failed'}],
                'actions': None
            }

    def _evaluate_basic(self, rule, context, logs):
        conditions = rule.conditions
        
        # Helper to get value from dot notation string
        def get_value_from_context(path, ctx):
            keys = path.split('.')
            val = ctx
            try:
                for k in keys:
                    val = val[k]
                return val
            except (KeyError, TypeError):
                return None

        # Check conditions
        all_passed = True
        
        cond_list = []
        if isinstance(conditions, dict):
                cond_list = conditions.get('all', conditions.get('any', []))
        elif isinstance(conditions, list):
            cond_list = conditions
            
        if not cond_list:
            logs.append({
                'name': "No conditions found",
                'status': 'INFO',
                'duration': '0ms'
            })
            
        for cond in cond_list:
            fact = cond.get('fact')
            operator = cond.get('operator')
            target_value = cond.get('value')
            
            actual_value = get_value_from_context(fact, context)
            
            result = False
            
            if operator == 'equal':
                result = (str(actual_value) == str(target_value))
            elif operator == 'notEqual':
                result = (str(actual_value) != str(target_value))
            elif operator == 'in':
                if isinstance(target_value, list):
                    result = actual_value in target_value
                else:
                    result = str(target_value) in str(actual_value)
            elif operator == 'notIn':
                if isinstance(target_value, list):
                    result = actual_value not in target_value
                else:
                    result = str(target_value) not in str(actual_value)
            elif operator == 'greaterThan':
                    try:
                        result = float(actual_value) > float(target_value)
                    except:
                        result = False
            elif operator == 'lessThan':
                    try:
                        result = float(actual_value) < float(target_value)
                    except:
                        result = False
            
            logs.append({
                'name': f"Check {fact} {operator} {target_value} (Got: {actual_value})",
                'status': 'Passed' if result else 'Failed',
                'duration': '0ms'
            })
            
            if not result:
                all_passed = False
                break
        
        final_status = 'Passed' if all_passed else 'Failed'
        logs.append({
            'name': "Final Result",
            'status': final_status,
            'duration': '0ms'
        })

        if all_passed:
            return {
                'result': True,
                'logs': logs,
                'actions': rule.actions
            }
        else:
            return {
                'result': False,
                'logs': logs,
                'actions': None
            }

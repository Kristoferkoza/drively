from functools import cache

from drf_spectacular.generators import SchemaGenerator


@cache
def request_body_serializers():
    """Every serializer a request body is parsed with, per the published schema."""
    generator = SchemaGenerator()
    schema = generator.get_schema(request=None, public=True)
    components = schema["components"]["schemas"]
    pending = [
        operation["requestBody"]
        for methods in schema["paths"].values()
        for operation in methods.values()
        if isinstance(operation, dict) and "requestBody" in operation
    ]
    names = set()
    while pending:
        node = pending.pop()
        if isinstance(node, list):
            pending.extend(node)
        elif isinstance(node, dict):
            name = node.get("$ref", "").rsplit("/", 1)[-1]
            if name and name not in names:
                names.add(name)
                pending.append(components.get(name, {}))
            pending.extend(node.values())
    # The registry is the only map from a component back to its serializer.
    return frozenset(
        component.object if isinstance(component.object, type) else type(component.object)
        for component in generator.registry._components.values()
        if component.name in names
    )

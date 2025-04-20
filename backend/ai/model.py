class Model:
    def __init__(self, model_name: str, temperature: float = 0.2):
        self.model_name = model_name
        self.temperature = temperature

    def invoke(self, prompt: str) -> str:
        raise NotImplementedError("Subclasses must implement this method")

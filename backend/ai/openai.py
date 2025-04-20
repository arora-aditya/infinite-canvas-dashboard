import os

from ai.model import Model
from langchain_openai import ChatOpenAI
from logger import logger


class OpenAI(Model):
    def __init__(self, model_name: str, temperature: float = 0.2):
        super().__init__(model_name, temperature)

        self.model = ChatOpenAI(
            model_name=model_name,
            temperature=temperature,
            openai_api_key=os.getenv("OPENAI_API_KEY"),
        )

    def invoke(self, prompt: str) -> str:
        logger.info(f"Invoking OpenAI with prompt: {prompt}")
        return self.model.invoke(prompt)

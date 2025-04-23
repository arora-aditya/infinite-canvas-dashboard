import os
from typing import Any, Dict, List

import yaml
from fastapi import HTTPException
from logger import logger

# Database file path
DATABASE_FILE = "database.yaml"


# Custom YAML dumper to handle string literals properly
class LiteralStringDumper(yaml.SafeDumper):
    def represent_scalar(self, tag, value, style=None):
        if isinstance(value, str) and "\n" in value:
            style = "|"  # Use literal block style for strings with newlines
        return super().represent_scalar(tag, value, style)


# Function to read widgets from database
def read_widgets_from_db() -> List[Dict[str, Any]]:
    try:
        if not os.path.exists(DATABASE_FILE):
            logger.info(
                f"Database file {DATABASE_FILE} does not exist, creating empty database"
            )
            with open(DATABASE_FILE, "w") as f:
                yaml.safe_dump({"widgets": []}, f)
            return []

        with open(DATABASE_FILE, "r") as f:
            data = yaml.safe_load(f)
            return data.get("widgets", [])
    except Exception as e:
        logger.error(f"Error reading widgets from database: {str(e)}", exc_info=True)
        return []


# Function to write widgets to database
def write_widgets_to_db(widgets: List[Dict[str, Any]]) -> None:
    try:
        with open(DATABASE_FILE, "w") as f:
            yaml.dump(
                {"widgets": widgets},
                f,
                sort_keys=False,
                indent=2,
                Dumper=LiteralStringDumper,
                allow_unicode=True,
            )
        logger.info(f"Successfully wrote {len(widgets)} widgets to database")
    except Exception as e:
        logger.error(f"Error writing widgets to database: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500, detail=f"Error saving widget to database: {str(e)}"
        )


# Function to add a widget to the database
def add_widget_to_db(widget: Dict[str, Any]) -> None:
    widgets = read_widgets_from_db()
    widgets.append(widget)
    write_widgets_to_db(widgets)


# Function to update a widget in the database
def update_widget_in_db(
    widget_id: str, updated_widget: Dict[str, Any]
) -> Dict[str, Any]:
    widgets = read_widgets_from_db()
    for i, widget in enumerate(widgets):
        if widget["id"] == widget_id:
            # Update only the fields that are provided
            for key, value in updated_widget.items():
                if value is not None:
                    widgets[i][key] = value
            write_widgets_to_db(widgets)
            return widgets[i]

    raise HTTPException(status_code=404, detail="Widget not found")


# Function to delete a widget from the database
def delete_widget_from_db(widget_id: str) -> None:
    widgets = read_widgets_from_db()
    for i, widget in enumerate(widgets):
        if widget["id"] == widget_id:
            widgets.pop(i)
            write_widgets_to_db(widgets)
            return
    raise HTTPException(status_code=404, detail="Widget not found")

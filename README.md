# PlanCraft — Architectural Floor Plan Designer

PlanCraft is a browser-based architectural design studio for creating, editing, and organizing floor plans. It provides an interactive workspace where users can design rooms, arrange furniture, add architectural elements, and visualize building layouts.

## Features

- Interactive floor plan editor
- Create and edit rooms, walls, doors, and windows
- Add and arrange furniture components
- Room dimensions and measurement tools
- Grid-based alignment and snapping
- Multiple design layers
- Undo and redo functionality
- Ready-made floor plan templates
- Project library and design management
- Export and save floor plan designs
- Responsive design workspace

## Technology Stack

- Python
- Flask
- Flask Blueprints
- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- SVG / Canvas
- JSON file-based storage

## Project Structure

```text
PlanCraft/
├── app.py
├── config.py
├── requirements.txt
├── data/
├── blueprints/
│   ├── auth/
│   ├── dashboard/
│   ├── projects/
│   └── editor/
├── templates/
├── static/
│   ├── css/
│   ├── js/
│   └── assets/
└── README.md
```

## Installation

1. Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

2. Navigate into the project:

```bash
cd PlanCraft
```

3. Create a virtual environment:

```bash
python -m venv venv
```

4. Activate it on Windows:

```bash
venv\Scripts\activate
```

5. Install dependencies:

```bash
pip install -r requirements.txt
```

6. Start the application:

```bash
python app.py
```

Open `http://127.0.0.1:5000/` in your browser.

## Storage

PlanCraft uses local JSON files for application data and browser storage where appropriate. No database or external API key is required.

## Design Direction

Warm architectural aesthetics with stone backgrounds, graphite typography, terracotta accents, and sage details.

## Project Goal

To provide an accessible architectural planning environment where users can create and manage floor plan concepts directly from their browser.

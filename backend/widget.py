def generate_clock_widget(timezone: str = "UTC") -> str:
    return f"""
    window.widgetApi = {{
        init: function(container) {{
            const timeElement = document.createElement('div');
            const timezoneElement = document.createElement('div');
            
            timeElement.style.fontSize = '2rem';
            timeElement.style.fontWeight = 'bold';
            timeElement.style.textAlign = 'center';
            timezoneElement.style.marginTop = '0.5rem';
            timezoneElement.style.fontSize = '0.875rem';
            timezoneElement.style.color = '#64748b';
            timezoneElement.style.textAlign = 'center';
            
            container.appendChild(timeElement);
            container.appendChild(timezoneElement);
            
            function updateTime() {{
                const now = new Date();
                const options = {{
                    hour: 'numeric',
                    minute: 'numeric',
                    second: 'numeric',
                    timeZone: '{timezone}',
                    hour12: true
                }};
                timeElement.textContent = now.toLocaleTimeString('en-US', options);
                timezoneElement.textContent = '{timezone}';
            }}
            
            updateTime();
            const interval = setInterval(updateTime, 1000);
            
            // Return cleanup function
            return function cleanup() {{
                clearInterval(interval);
            }};
        }}
    }};
    """


def generate_weather_widget(location: str = "Tokyo") -> str:
    return f"""
    window.widgetApi = {{
        init: function(container) {{
            const tempElement = document.createElement('div');
            const conditionElement = document.createElement('div');
            const locationElement = document.createElement('div');
            
            tempElement.style.fontSize = '3rem';
            tempElement.style.fontWeight = 'bold';
            tempElement.style.textAlign = 'center';
            conditionElement.style.marginTop = '0.5rem';
            conditionElement.style.fontSize = '1.125rem';
            conditionElement.style.textAlign = 'center';
            locationElement.style.marginTop = '0.25rem';
            locationElement.style.fontSize = '0.875rem';
            locationElement.style.color = '#64748b';
            locationElement.style.textAlign = 'center';
            
            container.appendChild(tempElement);
            container.appendChild(conditionElement);
            container.appendChild(locationElement);
            
            // In a real app, this would fetch from a weather API
            tempElement.textContent = '23°C';
            conditionElement.textContent = 'Partly Cloudy';
            locationElement.textContent = '{location}';
            
            // Return cleanup function
            return function cleanup() {{}};
        }}
    }};
    """


def generate_todo_widget(items: list = None) -> str:
    if items is None:
        items = []

    return f"""
    window.widgetApi = {{
        init: function(container) {{
            const inputContainer = document.createElement('div');
            const input = document.createElement('input');
            const addButton = document.createElement('button');
            const todoList = document.createElement('ul');
            
            inputContainer.style.marginBottom = '0.5rem';
            inputContainer.style.display = 'flex';
            inputContainer.style.gap = '0.5rem';
            
            input.type = 'text';
            input.placeholder = 'Add a task...';
            input.style.flex = '1';
            input.style.padding = '0.5rem';
            input.style.borderRadius = '0.25rem';
            input.style.border = '1px solid #e2e8f0';
            
            addButton.textContent = 'Add';
            addButton.style.padding = '0.5rem 1rem';
            addButton.style.backgroundColor = '#3b82f6';
            addButton.style.color = 'white';
            addButton.style.borderRadius = '0.25rem';
            addButton.style.border = 'none';
            addButton.style.cursor = 'pointer';
            
            todoList.style.listStyle = 'none';
            todoList.style.padding = '0';
            todoList.style.margin = '0';
            todoList.style.overflowY = 'auto';
            todoList.style.maxHeight = 'calc(100% - 3rem)';
            
            inputContainer.appendChild(input);
            inputContainer.appendChild(addButton);
            container.appendChild(inputContainer);
            container.appendChild(todoList);
            
            let todos = {items};
            
            function renderTodos() {{
                todoList.innerHTML = '';
                todos.forEach((todo, index) => {{
                    const li = document.createElement('li');
                    li.style.display = 'flex';
                    li.style.alignItems = 'center';
                    li.style.padding = '0.5rem';
                    li.style.marginBottom = '0.25rem';
                    li.style.backgroundColor = '#f1f5f9';
                    li.style.borderRadius = '0.25rem';
                    
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.style.marginRight = '0.5rem';
                    
                    const span = document.createElement('span');
                    span.textContent = todo;
                    
                    li.appendChild(checkbox);
                    li.appendChild(span);
                    todoList.appendChild(li);
                }});
                
                if (todos.length === 0) {{
                    const emptyMessage = document.createElement('li');
                    emptyMessage.textContent = 'No tasks yet';
                    emptyMessage.style.textAlign = 'center';
                    emptyMessage.style.color = '#64748b';
                    emptyMessage.style.fontSize = '0.875rem';
                    todoList.appendChild(emptyMessage);
                }}
            }}
            
            addButton.addEventListener('click', () => {{
                const newTodo = input.value.trim();
                if (newTodo) {{
                    todos.push(newTodo);
                    input.value = '';
                    renderTodos();
                }}
            }});
            
            input.addEventListener('keydown', (e) => {{
                if (e.key === 'Enter') {{
                    const newTodo = input.value.trim();
                    if (newTodo) {{
                        todos.push(newTodo);
                        input.value = '';
                        renderTodos();
                    }}
                }}
            }});
            
            renderTodos();
            
            // Return cleanup function
            return function cleanup() {{
                input.removeEventListener('keydown', null);
                addButton.removeEventListener('click', null);
            }};
        }}
    }};
    """


def generate_tic_tac_toe_widget() -> str:
    return """
    (function() {
        const container = document.getElementById('widget-container');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        container.appendChild(canvas);
        
        const gridSize = 3;
        const cellSize = Math.min(canvas.width, canvas.height) / gridSize;
        let board = [
            ['', '', ''],
            ['', '', ''],
            ['', '', '']
        ];
        let currentPlayer = 'X';
        let gameOver = false;
        
        function drawGrid() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            
            for (let i = 1; i < gridSize; i++) {
                ctx.beginPath();
                ctx.moveTo(i * cellSize, 0);
                ctx.lineTo(i * cellSize, gridSize * cellSize);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(0, i * cellSize);
                ctx.lineTo(gridSize * cellSize, i * cellSize);
                ctx.stroke();
            }
            
            for (let row = 0; row < gridSize; row++) {
                for (let col = 0; col < gridSize; col++) {
                    const mark = board[row][col];
                    if (mark) {
                        drawMark(mark, row, col);
                    }
                }
            }
        }
        
        function drawMark(mark, row, col) {
            const x = col * cellSize + cellSize / 2;
            const y = row * cellSize + cellSize / 2;
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.font = `${cellSize * 0.8}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#000';
            ctx.fillText(mark, x, y);
        }
        
        function checkWin(player) {
            for (let r = 0; r < gridSize; r++) {
                if (board[r].every(cell => cell === player)) return true;
            }
            for (let c = 0; c < gridSize; c++) {
                let win = true;
                for (let r = 0; r < gridSize; r++) {
                    if (board[r][c] !== player) {
                        win = false;
                        break;
                    }
                }
                if (win) return true;
            }
            if (board[0][0] === player && board[1][1] === player && board[2][2] === player) return true;
            if (board[0][2] === player && board[1][1] === player && board[2][0] === player) return true;
            return false;
        }
        
        function checkDraw() {
            for (let r = 0; r < gridSize; r++) {
                for (let c = 0; c < gridSize; c++) {
                    if (board[r][c] === '') return false;
                }
            }
            return true;
        }
        
        function handleClick(event) {
            if (gameOver) return;
            const rect = canvas.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            const col = Math.floor(x / cellSize);
            const row = Math.floor(y / cellSize);
            
            if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
                if (board[row][col] === '') {
                    board[row][col] = currentPlayer;
                    drawGrid();
                    if (checkWin(currentPlayer)) {
                        alert(currentPlayer + ' wins!');
                        gameOver = true;
                    } else if (checkDraw()) {
                        alert('Draw!');
                        gameOver = true;
                    } else {
                        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
                    }
                }
            }
        }
        
        drawGrid();
        canvas.addEventListener('click', handleClick);
    })();
    """

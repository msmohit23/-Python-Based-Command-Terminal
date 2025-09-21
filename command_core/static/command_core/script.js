document.addEventListener('DOMContentLoaded', function() {
    const commandInput = document.getElementById('command-input');
    const terminalOutput = document.getElementById('terminal-output');
    const promptElement = document.getElementById('prompt-path');
    
    // Initialize the terminal with a welcome message and prompt
    function initTerminal() {
        addOutput('Django Command Terminal', 'welcome');
        addOutput('Type "help" for available commands.', 'info');
        updatePrompt();
    }
    
    // Function to add output to the terminal with styling
    function addOutput(text, type = '') {
        const outputLine = document.createElement('div');
        outputLine.textContent = text;
        
        // Apply styling based on type
        if (type === 'error') {
            outputLine.classList.add('error');
        } else if (type === 'success') {
            outputLine.classList.add('success');
        } else if (type === 'warning') {
            outputLine.classList.add('warning');
        } else if (type === 'welcome') {
            outputLine.style.color = '#bd93f9';
            outputLine.style.fontWeight = 'bold';
        } else if (type === 'info') {
            outputLine.style.color = '#bfbfbf';
            outputLine.style.fontStyle = 'italic';
        }
        
        terminalOutput.appendChild(outputLine);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }
    
    // Function to update the prompt with typing animation
    function updatePrompt() {
        // Get current working directory from the last output line or default
        const lastLine = terminalOutput.lastElementChild;
        let cwd = 'D:\\first project\\Python-Based Command Terminal'; // Default path
        
        // Try to get the current directory from the last command output if available
        // For now, we'll use a simple approach - in a real implementation, 
        // you'd want to parse the session data or use a more robust method
        
        // For demonstration purposes, we'll just show the default path
        promptElement.textContent = cwd + '> ';
    }
    
    // Typing animation effect for prompt
    function animatePromptText(text, callback) {
        let i = 0;
        promptElement.textContent = '';
        const typingInterval = setInterval(() => {
            if (i < text.length) {
                promptElement.textContent += text.charAt(i);
                i++;
            } else {
                clearInterval(typingInterval);
                if (callback) callback();
            }
        }, 100); // Adjust speed here (milliseconds per character)
    }
    
    // Function to execute command
    async function executeCommand(command) {
        try {
            // Add the command to output with typing effect
            addOutput(promptElement.textContent + command);
            
            const response = await fetch('/api/execute/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ command: command })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // Display the command output with appropriate styling
            if (data.output) {
                // Check if output contains error indicators
                if (data.output.toLowerCase().includes('error') || data.output.toLowerCase().includes('failed')) {
                    addOutput(data.output, 'error');
                } else if (data.output.toLowerCase().includes('success') || data.output.toLowerCase().includes('done')) {
                    addOutput(data.output, 'success');
                } else {
                    addOutput(data.output);
                }
            }
            
            // Update the prompt with the current working directory
            if (data.cwd) {
                animatePromptText(data.cwd + '> ', () => {
                    // Animation complete callback if needed
                });
            } else {
                updatePrompt(); // fallback to default
            }
            
        } catch (error) {
            addOutput('Error executing command: ' + error.message, 'error');
            updatePrompt(); // restore prompt on error
        }
    }
    
    // Event listener for Enter key
    commandInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const command = commandInput.value.trim();
            if (command) {
                executeCommand(command);
                commandInput.value = '';
            }
        }
    });
    
    // Input focus effects
    commandInput.addEventListener('focus', function() {
        this.style.borderColor = '#bd93f9';
        this.style.boxShadow = '0 0 0 2px rgba(189, 147, 249, 0.3)';
    });
    
    commandInput.addEventListener('blur', function() {
        this.style.borderColor = '#44475a';
        this.style.boxShadow = 'none';
    });
    
    // Focus the input field on load
    commandInput.focus();
    
    // Initialize the terminal
    initTerminal();
});

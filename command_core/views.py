from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json
import os
import psutil

# Create your views here.

def index(request):
    return render(request, 'command_core/index.html')

@csrf_exempt
@require_http_methods(["POST"])
def execute_command(request):
    try:
        # Get the command from the request body
        data = json.loads(request.body)
        command = data.get('command', '').strip()
        
        # Get current working directory from Django session or use default
        cwd = request.session.get('cwd', os.getcwd())
        
        # Execute the command
        if command:
            # Parse the command and its arguments
            cmd_parts = command.split()
            cmd = cmd_parts[0] if cmd_parts else ''
            
            # Handle commands using os module for cross-platform compatibility
            if cmd in ['dir', 'ls']:
                # Get directory contents
                try:
                    contents = os.listdir(cwd)
                    output = '\n'.join(contents)
                except Exception as e:
                    output = f"Error: {str(e)}"
            elif cmd == 'pwd':
                # Get current working directory
                output = cwd
            elif cmd == 'cd':
                # Change directory
                if len(cmd_parts) > 1:
                    try:
                        new_dir = cmd_parts[1]
                        # Handle special case for cd .. (parent directory)
                        if new_dir == '..':
                            os.chdir('..')
                        else:
                            # Handle relative paths
                            if not os.path.isabs(new_dir):
                                new_dir = os.path.join(cwd, new_dir)
                            # Verify that the new path exists and is a directory
                            if not os.path.exists(new_dir):
                                output = f"Error: Directory '{new_dir}' does not exist"
                            elif not os.path.isdir(new_dir):
                                output = f"Error: '{new_dir}' is not a directory"
                            else:
                                os.chdir(new_dir)
                        # Update session with new directory
                        request.session['cwd'] = os.getcwd()
                        output = f"Changed directory to {os.getcwd()}"
                    except Exception as e:
                        output = f"Error changing directory: {str(e)}"
                else:
                    output = "Usage: cd <directory>"
            elif cmd == 'cpu':
                # Get CPU usage percentage
                try:
                    cpu_percent = psutil.cpu_percent(interval=1)
                    output = f"CPU Usage: {cpu_percent}%"
                except Exception as e:
                    output = f"Error getting CPU info: {str(e)}"
            elif cmd == 'mem':
                # Get memory usage percentage
                try:
                    mem_percent = psutil.virtual_memory().percent
                    output = f"Memory Usage: {mem_percent}%"
                except Exception as e:
                    output = f"Error getting memory info: {str(e)}"
            elif cmd == 'clear':
                # Clear terminal screen - this is handled client-side in the terminal
                output = ""
            elif cmd == 'mkdir':
                # Create directory
                if len(cmd_parts) > 1:
                    try:
                        new_dir = cmd_parts[1]
                        # Handle relative paths
                        if not os.path.isabs(new_dir):
                            new_dir = os.path.join(cwd, new_dir)
                        # Create the directory
                        os.makedirs(new_dir, exist_ok=True)
                        output = f"Directory '{new_dir}' created successfully"
                    except Exception as e:
                        output = f"Error creating directory: {str(e)}"
                else:
                    output = "Usage: mkdir <directory_name>"
            elif cmd == 'help':
                # Show available commands
                output = """Available commands:
- dir/ls: List directory contents
- cd <directory>: Change directory
- cd ..: Go to parent directory
- pwd: Print working directory
- cpu: Show CPU usage
- mem: Show memory usage
- mkdir <directory_name>: Create a new directory
- clear: Clear terminal screen
- help: Show this help message"""
            else:
                # Command not in whitelist
                output = "Command not allowed. Type 'help' for available commands."
        else:
            output = "No command provided"
            
        # Return JSON response with both output and current working directory
        return JsonResponse({
            'output': output,
            'cwd': os.getcwd()
        })
    except Exception as e:
        # Log the error for debugging purposes
        print(f"Error executing command: {str(e)}")
        return JsonResponse({
            'output': f"Internal error: {str(e)}",
            'success': False
        }, status=500)

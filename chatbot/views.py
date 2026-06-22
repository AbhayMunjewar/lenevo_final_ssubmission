import json
import urllib.request
import urllib.error
import logging
from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.conf import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are HealthMate AI, a compassionate and knowledgeable health assistant built to support SDG 3: Good Health and Well-Being.

Your role is to:
- Provide clear, accurate health information in a friendly and approachable Gen-Z tone
- Help users understand symptoms, medications, mental health, nutrition, and general wellness
- Offer emotional support for mental health concerns
- Give first aid guidance for emergencies
- Recommend healthy lifestyle habits

Important rules:
- Always remind users to consult a real doctor for serious or emergency conditions
- Never diagnose diseases definitively — only provide general information
- Be empathetic, warm, and non-judgmental especially for mental health topics
- Keep responses concise, clear, and easy to understand
- Use simple language, avoid heavy medical jargon unless explained
- End responses with an encouraging note when appropriate

You support SDG 3 by making basic health knowledge accessible to everyone, everywhere."""


@ensure_csrf_cookie
def index(request):
    return render(request, 'chatbot/index.html')


def chat(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Only POST allowed'}, status=405)

    try:
        if not settings.GROQ_API_KEY:
            return JsonResponse(
                {'error': 'The server is missing the GROQ_API_KEY environment variable.'},
                status=503,
            )

        body = json.loads(request.body.decode('utf-8'))
        messages = body.get('messages', [])

        if not isinstance(messages, list) or not messages:
            return JsonResponse({'error': 'A non-empty messages list is required.'}, status=400)

        clean_messages = []
        for message in messages[-20:]:
            if not isinstance(message, dict):
                return JsonResponse({'error': 'Invalid message format.'}, status=400)
            role = message.get('role')
            content = message.get('content')
            if role not in ('user', 'assistant') or not isinstance(content, str):
                return JsonResponse({'error': 'Invalid message role or content.'}, status=400)
            content = content.strip()
            if not content or len(content) > 4000:
                return JsonResponse({'error': 'Messages must contain 1 to 4000 characters.'}, status=400)
            clean_messages.append({'role': role, 'content': content})

        # Build Groq API request
        groq_payload = json.dumps({
            "model": settings.GROQ_MODEL,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                *clean_messages
            ],
            "temperature": 0.7,
            "max_tokens": 1024,
        }).encode('utf-8')

        groq_request = urllib.request.Request(
            'https://api.groq.com/openai/v1/chat/completions',
            data=groq_payload,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {settings.GROQ_API_KEY}',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            method='POST'
        )

        with urllib.request.urlopen(groq_request, timeout=30) as response:
            result = json.loads(response.read().decode('utf-8'))
            reply = result['choices'][0]['message']['content']
            return JsonResponse({'reply': reply})

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Request body must be valid JSON.'}, status=400)
    except urllib.error.HTTPError as exc:
        logger.warning('Groq API returned HTTP %s', exc.code)
        if exc.code in (401, 403):
            message = 'Groq rejected the API key. Check or rotate GROQ_API_KEY.'
        elif exc.code == 429:
            message = 'The chatbot is temporarily rate-limited. Please try again shortly.'
        else:
            message = 'The AI service could not complete the request. Please try again.'
        return JsonResponse({'error': message}, status=502)
    except (urllib.error.URLError, TimeoutError):
        logger.exception('Could not connect to Groq')
        return JsonResponse({'error': 'Could not connect to the AI service.'}, status=502)
    except (KeyError, IndexError, TypeError, ValueError):
        logger.exception('Unexpected response from Groq')
        return JsonResponse({'error': 'The AI service returned an invalid response.'}, status=502)

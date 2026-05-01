import asyncio, websockets, json

async def test():
    # First upload a file to get a job_id
    import httpx, uuid
    async with httpx.AsyncClient(timeout=30.0) as client:
        with open('outputs/temp/ws_verify.csv', 'rb') as f:
            r = await client.post(
                'http://localhost:8000/api/upload',
                files={'file': ('test.csv', f, 'text/csv')}
            )
        job_id = r.json()['job_id']
        print(f'Job ID: {job_id}')

        # Start analysis
        await client.post('http://localhost:8000/api/analyze',
            json={'job_id': job_id, 'file_path': r.json()['file_path'],
                  'target_column': None, 'force_full': False})

    # Connect WebSocket and listen
    uri = f'ws://localhost:8000/ws/{job_id}'
    async with websockets.connect(uri) as ws:
        print('WebSocket connected')
        count = 0
        async for message in ws:
            data = json.loads(message)
            count += 1
            print(f'[{count}] {data["progress"]}% | '
                  f'{data["stage"]} | {data["message"]}')
            if data.get('status') in ('completed', 'failed'):
                print(f'Final status: {data["status"]}')
                break

asyncio.run(test())

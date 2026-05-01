import asyncio
import websockets
import json
import threading
import time
import sys
sys.path.insert(0, '.')

# Test 1: callback fires correctly
def test_callback():
    import pandas as pd, numpy as np
    from main import DataAnalysisAgent

    updates = []
    def cb(u):
        updates.append(u)
        print(f"  [{u['progress']:3d}%] {u['stage']}: {u['message']}")

    import os
    os.makedirs('outputs/temp', exist_ok=True)
    df = pd.DataFrame(np.random.randn(500, 5), columns=list('abcde'))
    df['category'] = np.random.choice(['A','B','C'], 500)
    df.to_csv('outputs/temp/ws_verify.csv', index=False)

    agent = DataAnalysisAgent(verbose=False)
    result = agent.analyze(
        'outputs/temp/ws_verify.csv',
        progress_callback=cb
    )

    print(f"\nTotal updates received: {len(updates)}")
    assert len(updates) >= 8, \
        f"Expected >= 8 updates, got {len(updates)}"
    assert updates[-1]['progress'] == 100, \
        f"Last update should be 100%, got {updates[-1]['progress']}"
    assert 'figures' in result, "figures key missing from results"
    print("TEST 1 PASSED: Callback fires correctly")
    return result

# Test 2: jobs dict updates correctly
def test_job_update():
    from api_server import jobs, _run_analysis
    import uuid

    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        "status": "running", "progress": 0,
        "stage": "starting", "message": "",
        "results": None, "error": None
    }

    thread = threading.Thread(
        target=_run_analysis,
        args=(job_id, 'outputs/temp/ws_verify.csv', None, False)
    )
    thread.daemon = True
    thread.start()

    # Poll for progress changes
    progress_values = set()
    for _ in range(60):  # max 30 seconds
        time.sleep(0.05)
        p = jobs[job_id].get('progress', 0)
        if p not in progress_values:
            progress_values.add(p)
            print(f"  Job progress: {p}% - {jobs[job_id].get('stage')}")
        if jobs[job_id].get('status') in ('completed', 'failed'):
            break

    thread.join(timeout=5)
    status = jobs[job_id]['status']
    print(f"\nFinal status: {status}")
    assert status == 'completed', \
        f"Expected completed, got {status}: {jobs[job_id].get('error')}"
    assert len(progress_values) >= 5, \
        f"Expected >= 5 distinct progress values, got {len(progress_values)}"
    print("TEST 2 PASSED: Jobs dict updates correctly")

if __name__ == '__main__':
    print("=" * 50)
    print("TEST 1: Progress callback")
    print("=" * 50)
    test_callback()

    print("\n" + "=" * 50)
    print("TEST 2: Job dict update simulation")
    print("=" * 50)
    test_job_update()

    print("\n" + "=" * 50)
    print("ALL WEBSOCKET BACKEND TESTS PASSED")
    print("=" * 50)

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from ws_handler import router as ws_router
import uvicorn


app = FastAPI()
app.include_router(ws_router)
app.mount("/static", StaticFiles(directory="static"), name="static")
@app.get('/')
async def root():
    return {"message": "Hello from Yaoza Cards!"}

if __name__ == '__main__':
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
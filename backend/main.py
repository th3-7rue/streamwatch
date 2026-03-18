from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io
from tmdb_client import process_movies

app = FastAPI(title="StreamWatch API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "StreamWatch API is running"}

@app.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Il file deve essere un CSV.")
    
    contents = await file.read()
    try:
        # Usiamo pandas per processare il CSV generato da Letterboxd
        df = pd.read_csv(io.StringIO(contents.decode('utf-8', errors='replace')))
        
        # Check for either Title or Name (Letterboxd watchlist uses Name)
        title_col = 'Name' if 'Name' in df.columns else 'Title'
        
        required_columns = [title_col, 'Year']
        if not all(col in df.columns for col in required_columns):
            raise HTTPException(status_code=400, detail=f"Il CSV deve contenere le colonne '{title_col}' e 'Year'.")
        
        # Estrae i dati filtrando le righe vuote o senza titolo
        movies = df[[title_col, 'Year']].dropna(subset=[title_col]).rename(columns={title_col: 'Title'}).to_dict('records')
        
        # Per ora limitiamo a 100 per evitare rate limit e lunghi tempi di attesa 
        # (si può implementare paginazione o websocket in futuro)
        movies = movies[:100] 
        
        results = await process_movies(movies)
        return {"movies": results}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Errore durante l'elaborazione del file: {str(e)}")

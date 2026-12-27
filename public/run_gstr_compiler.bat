@echo off
rem MediFlow ERP - Isolated PEP 668 GST Compiler Launcher for Windows
echo ===============================================================
echo   MediFlow ERP - Isolated GST Compiler Launcher (Windows)
echo ===============================================================
if not exist ".venv" (
    echo [*] Initializing virtual environment .venv...
    python -m venv .venv
)
if exist ".venv\Scripts\activate.bat" (
    call .venv\Scripts\activate.bat
)
echo [*] Installing / verifying openpyxl and pandas...
pip install -q pandas openpyxl
echo [*] Compiling GST statutory returns...
python gstr_report_generator.py %*
echo.
echo [+] Generation complete! Check gstr1_report.xlsx, inward_purchase_register_gstr2b_recon.xlsx, and gstr3b_report.xlsx
pause

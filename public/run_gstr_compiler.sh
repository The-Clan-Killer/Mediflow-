#!/usr/bin/env bash
# MediFlow ERP - Isolated PEP 668 GST Compiler Launcher
PY_CMD="python3"
command -v python3 >/dev/null 2>&1 || PY_CMD="python"

if [ ! -d ".venv" ]; then
    $PY_CMD -m venv .venv 2>/dev/null || virtualenv .venv 2>/dev/null || true
fi

if [ -f ".venv/bin/activate" ]; then
    source .venv/bin/activate
elif [ -f ".venv/Scripts/activate" ]; then
    source .venv/Scripts/activate
fi

if command -v pip >/dev/null 2>&1; then
    pip install -q pandas openpyxl 2>/dev/null || true
elif command -v pip3 >/dev/null 2>&1; then
    pip3 install -q pandas openpyxl 2>/dev/null || true
fi

$PY_CMD gstr_report_generator.py "$@"

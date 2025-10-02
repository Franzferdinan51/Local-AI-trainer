# Liquid Audio Agent - File Guide

## 🚀 **Essential Scripts (What You Actually Use)**

### `start.bat` - **MAIN STARTUP SCRIPT**
- **Purpose**: Start your Liquid Audio Agent with GPU acceleration
- **Usage**: Double-click this file
- **Does**: System check → GPU patch → Start server

### `test_gpu_performance.bat` - **Performance Testing**
- **Purpose**: Test GPU flash attention performance
- **Usage**: Run to verify GPU acceleration is working
- **Shows**: Speedup, tokens/sec, memory usage

### `check_system.bat` - **System Status**
- **Purpose**: Quick health check of your setup
- **Usage**: Verify everything is working properly

### `install_gpu_flash_attn.bat` - **Installation (One-time)**
- **Purpose**: Install GPU flash attention (if needed)
- **Usage**: Only run if setup gets corrupted

## ⚡ **Core Files (Don't Delete These)**

### `flash_attention_gpu.py` - **GPU Flash Attention Engine**
- **Purpose**: GPU-accelerated flash attention implementation
- **Why needed**: 5x speedup for your audio model
- **Used by**: `liquid_audio_gpu_patch.py`

### `liquid_audio_gpu_patch.py` - **GPU Patch**
- **Purpose**: Patches flash_attn imports to use GPU version
- **Why needed**: Makes your audio model work with GPU acceleration
- **Used by**: `start.bat` (automatically applied)

## 🗂️ **Liquid Audio Agent Directory**

```
liquid-audio-agent/
├── mcp-server.py              # Main audio server
├── App.tsx                    # React frontend
├── package.json               # Dependencies
└── [other React files]        # Web interface
```

## 🎯 **Daily Usage**

**Just run:**
```
start.bat
```

**If you want to test performance:**
```
test_gpu_performance.bat
```

**If something seems wrong:**
```
check_system.bat
```

## ⚠️ **Files Removed (Not Needed)**

- `install_cpu_attention.bat` - You have GPU, not CPU
- `fix_dependencies.bat` - No longer needed
- `switch_to_gpu.bat` - Already on GPU
- `start_audio_model.bat` - Replaced by `start.bat`
- `run_gpu_patch.bat` - Handled by `start.bat`
- `cpu_attention_demo.py` - CPU version (you have GPU)
- `flash_attention_cpu.py` - CPU version (you have GPU)
- `liquid_audio_cpu_patch.py` - CPU version (you have GPU)
- `test_gpu_audio_model.py` - Replaced by `test_gpu_performance.bat`

**Clean and simple!** 🎉
"""Pinned local downloads. Excludes all model files from version control."""
from pathlib import Path
import hashlib, json, sys, subprocess

def download(url,dest,expected):
    path=Path(dest)
    path.parent.mkdir(exist_ok=True,parents=True)
    if not path.exists():
        tmp=path.with_suffix(path.suffix+'.part')
        subprocess.run(['curl','--retry','3','-fsSL',url,'-o',str(tmp)],check=True)
        tmp.replace(path)
    with path.open('rb') as stream:
        if hashlib.file_digest(stream,'sha256').hexdigest()!=expected:
            raise ValueError('Check local file '+str(path))

if __name__=='__main__':
    manifest=json.loads(Path('unified/checksums.json').read_text())
    for key in sys.argv[1:]:
        if key=='maps':
            base='https://raw.githubusercontent.com/aourednik/historical-basemaps/2bc211ee968eef5706857a171e68c199ae47c80f/geojson/'
            for year,sha in json.loads(Path('historical/maps.json').read_text()).items():
                download(base+'world_'+year+'.geojson','models/maps/'+year+'.geojson',sha)
            continue
        if key=='cartoon':
            import tempfile
            target=Path('.refs/cartoon')
            if target.exists():
                raise FileExistsError('Cartoon runtime already exists, preserving it')
            target.parent.mkdir(exist_ok=True)
            with tempfile.TemporaryDirectory() as tmp:
                pin='76e8c1c7f72e20626836f3bf5af7a4c727bcddbd'
                subprocess.run(['git','init','-q',tmp],check=True)
                subprocess.run(['git','-C',tmp,'fetch','--depth=1','https://github.com/punitsinghthakur/indian-2d-cartoon-story-generator.git',pin],check=True)
                target.mkdir()
                subprocess.run(['git','-C',tmp,'--work-tree='+str(target.resolve()),'checkout',pin,'--','cartoon','assets','assetRegistry.json','channel.config.json'],check=True)
            continue
        if key=='legacy':
            import tempfile,shutil
            with tempfile.TemporaryDirectory() as tmp:
                pin='0c98e358bffff29348b645322e85c40da6b5be84'
                def git(*args):
                    subprocess.run(['git','-C',tmp,*args],check=True)
                git('init','-q')
                git('sparse-checkout','set','models/kokoro','public/audio')
                git('fetch','--depth=1','https://github.com/punitsinghthakur/demo-V1.2.4.git',pin)
                git('checkout','--detach',pin)
                for folder in ['models/kokoro','public/audio']:
                    for f in (Path(tmp)/folder).rglob('*'):
                        if f.is_file():
                            dest=f.relative_to(tmp)
                            dest.parent.mkdir(parents=True,exist_ok=True)
                            if not dest.exists():shutil.copyfile(f,dest)
            continue
        for name,sha in manifest[key].items():
            url={'mithi':'https://huggingface.co/Oomni/mithi-tiny/resolve/b56ed156bbcbd059bc70985542c01c16ed1d06ef/',
                 'asr':'https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/',
                 'lcm':'https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov/resolve/340a03e5488f36f7f222e6efa29819850ad7e4be/',
                 'kokoro':'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'}[key]
            download(url+name,Path('models')/key/name,sha)

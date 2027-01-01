# Run
    pip install -r requirements.txt
    python app.py        # open http://127.0.0.1:5000
Internet is needed (3D libraries load from esm.sh).

# Edit
- Text, projects, skill levels (0-100), links: content.json (add a project by copying its block)
- Photo: static/img/profile.jpg | CV: static/cv/resume.pdf
- Messages are saved in instance/messages.db (no email is sent)

# Your real 3D avatar
1. Create it from a clear front photo (e.g. Avatar SDK MetaPerson or Avaturn); export a rigged model.
2. Add Mixamo animations, merge in Blender, name the clips Idle, Wave, Walk, Talk.
3. Export as static/models/avatar.glb (aim under 5 MB, textures 1024-2048 px).

# Publishing
Use a production server (e.g. gunicorn) and set SECRET_KEY and HTTPS=1.

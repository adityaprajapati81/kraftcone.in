from django.urls import path

from . import views

urlpatterns = [
    path("", views.shoot_data_list),
    path("<int:item_id>/assign-editor/", views.assign_editor),
    path("<int:item_id>/received/", views.mark_received),
    path("<int:item_id>/file/", views.download),
    path("<int:item_id>/file/entries/", views.folder_entries),
    path("<int:item_id>/file/entry/", views.folder_entry),
    path("<int:item_id>/edited/", views.edit_done),
    path("<int:item_id>/edited-file/", views.download_edited),
    path("<int:item_id>/edited-file/entries/", views.edited_folder_entries),
    path("<int:item_id>/edited-file/entry/", views.edited_folder_entry),
]

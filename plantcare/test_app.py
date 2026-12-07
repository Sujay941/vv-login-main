from io import BytesIO
import os
import unittest
from unittest.mock import Mock, patch

from PIL import Image

os.environ["MONGODB_URI"] = ""

from app import DEMO_SCANS, app


class PlantCareRoutesTest(unittest.TestCase):
    def setUp(self):
        app.config.update(TESTING=True)
        DEMO_SCANS.clear()
        self.client = app.test_client()

    def test_primary_pages_render(self):
        for path in ("/", "/signin", "/history", "/upload", "/library", "/about"):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertIn(b"PlantCareAI", response.data)

    def test_signin_and_history_controls_render(self):
        signin = self.client.get("/signin")
        self.assertIn(b"Create account", signin.data)
        self.assertIn(b"Demo agronomist login", signin.data)
        self.assertIn(b"Continue as guest", signin.data)
        self.assertIn(b'minlength="8"', signin.data)

        history = self.client.get("/history")
        self.assertIn(b'class="history-open"', history.data)
        self.assertIn(b'class="history-delete"', history.data)

    def test_health_reports_demo_and_missing_database(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["model"], "demo-only")
        self.assertEqual(response.json["mongodb"], "unavailable")

    def test_upload_page_discloses_missing_database(self):
        response = self.client.get("/upload")
        self.assertIn(b"MongoDB is unavailable", response.data)

    def test_upload_result_is_disclosed_as_simulated(self):
        image_buffer = BytesIO()
        Image.new("RGB", (24, 24), color="green").save(image_buffer, format="PNG")
        image_buffer.seek(0)

        response = self.client.post(
            "/upload",
            data={
                "leaf_image": (image_buffer, "illustrative-leaf.png"),
                "illustrative_sample": "true",
            },
            content_type="multipart/form-data",
            follow_redirects=True,
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Simulated result", response.data)
        self.assertIn(b"not model confidence", response.data)
        self.assertIn(b"not saved to MongoDB", response.data)
        self.assertIn(b"generated illustration, not a real plant photo", response.data)
        self.assertIn(b"Confidence display", response.data)
        self.assertIn(b"Moderate risk", response.data)
        self.assertIn(b"First steps", response.data)
        self.assertIn(b"Severe cases", response.data)
        self.assertEqual(len(DEMO_SCANS), 1)

    def test_low_confidence_result_warns_the_user(self):
        scan_id = "low-confidence"
        DEMO_SCANS[scan_id] = {
            "_id": scan_id,
            "image_filename": "leaf.png",
            "original_filename": "leaf.png",
            "disease": "Tomato Early Blight",
            "confidence": 62,
            "risk": "Moderate risk",
            "created_at": None,
        }

        response = self.client.get(f"/result/{scan_id}")

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Low confidence", response.data)

    def test_upload_stores_image_in_gridfs_and_record_in_mongodb(self):
        image_buffer = BytesIO()
        Image.new("RGB", (24, 24), color="green").save(image_buffer, format="PNG")
        image_buffer.seek(0)
        collection = Mock()
        collection.database = object()
        bucket = Mock()
        bucket.upload_from_stream.return_value = "gridfs-image-id"

        with patch("app.get_scans_collection", return_value=collection), patch("app.GridFSBucket", return_value=bucket):
            response = self.client.post(
                "/upload",
                data={"leaf_image": (image_buffer, "leaf.png")},
                content_type="multipart/form-data",
            )

        self.assertEqual(response.status_code, 302)
        scan = next(iter(DEMO_SCANS.values()))
        self.assertTrue(scan["saved_to_mongo"])
        self.assertEqual(scan["image_storage"], "gridfs")
        self.assertEqual(scan["image_file_id"], "gridfs-image-id")
        bucket.upload_from_stream.assert_called_once()
        self.assertTrue(bucket.upload_from_stream.call_args.args[1])
        stored_record = collection.insert_one.call_args.args[0]
        self.assertEqual(stored_record["image_file_id"], "gridfs-image-id")

    def test_uploaded_image_is_read_from_gridfs(self):
        collection = Mock()
        collection.database = object()
        collection.find_one.return_value = {"image_file_id": "gridfs-image-id"}
        bucket = Mock()
        image_stream = Mock()
        image_stream.read.return_value = b"stored-image-bytes"
        image_stream.metadata = {"content_type": "image/png"}
        image_stream.__enter__ = Mock(return_value=image_stream)
        image_stream.__exit__ = Mock(return_value=False)
        bucket.open_download_stream.return_value = image_stream

        with patch("app.get_scans_collection", return_value=collection), patch("app.GridFSBucket", return_value=bucket):
            response = self.client.get("/uploads/leaf.png")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, b"stored-image-bytes")
        self.assertEqual(response.mimetype, "image/png")
        bucket.open_download_stream.assert_called_once_with("gridfs-image-id")

    def test_non_image_upload_is_rejected(self):
        response = self.client.post(
            "/upload",
            data={"leaf_image": (BytesIO(b"not an image"), "leaf.png")},
            content_type="multipart/form-data",
            follow_redirects=True,
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"could not be read as an image", response.data)
        self.assertEqual(len(DEMO_SCANS), 0)


if __name__ == "__main__":
    unittest.main()